export interface SMSResult {
  success: boolean;
  message: string;
  sentCount: number;
}

export interface RegisteredUser {
  phone: string;
  name: string;
}

export class SimpleSMSService {
  private twilioAccountSid = import.meta.env.VITE_TWILIO_ACCOUNT_SID;
  private twilioAuthToken = import.meta.env.VITE_TWILIO_AUTH_TOKEN;
  private twilioPhoneNumber = import.meta.env.VITE_TWILIO_PHONE_NUMBER;

  async sendEmergencyAlert(): Promise<SMSResult> {
    try {
      console.log('🚨 Starting SMS broadcast...');
      
      // Get all registered users
      const registeredUsers = await this.getRegisteredUsers();
      
      if (registeredUsers.length === 0) {
        return {
          success: false,
          message: 'No registered users found',
          sentCount: 0
        };
      }

      // Simple predefined message
      const alertMessage = this.generateAlertMessage();
      
      // Send SMS to all users (with delay to avoid rate limiting)
      let sentCount = 0;
      const messageSids: string[] = [];
      
      for (const user of registeredUsers) {
        try {
          const result = await this.sendSingleSMS(user.phone, alertMessage);
          messageSids.push(result.sid);
          sentCount++;
          console.log(`✅ SMS sent to ${user.name} (${user.phone})`);
          
          // Small delay to avoid Twilio rate limiting
          await new Promise(resolve => setTimeout(resolve, 1000));
        } catch (error) {
          console.error(`❌ Failed to send SMS to ${user.phone}:`, error);
        }
      }

      // Check message statuses after a short delay
      if (messageSids.length > 0) {
        console.log('⏳ Checking message statuses in 3 seconds...');
        setTimeout(async () => {
          for (const sid of messageSids) {
            await this.checkMessageStatus(sid);
          }
        }, 3000);
      }

      return {
        success: sentCount > 0,
        message: `SMS sent successfully to ${sentCount}/${registeredUsers.length} users`,
        sentCount
      };

    } catch (error) {
      console.error('💥 SMS broadcast failed:', error);
      return {
        success: false,
        message: 'Failed to send SMS alerts',
        sentCount: 0
      };
    }
  }

  private async getRegisteredUsers(): Promise<RegisteredUser[]> {
    // Using your verified phone number from Twilio console
    return [
      { phone: '+919462653990', name: 'Ocean Eye User' }  // Your verified Indian number
    ];
    
    // You can add more verified numbers here if you have them:
    // { phone: '+919876543210', name: 'Another User' }
  }

  private generateAlertMessage(): string {
    const currentTime = new Date().toLocaleTimeString('en-US', { 
      hour12: false,
      hour: '2-digit',
      minute: '2-digit'
    });
    
    // Short message under 160 characters for single SMS
    return `🌊 OCEAN EYE ALERT: HIGH TSUNAMI WARNING at ${currentTime}. Move to higher ground immediately! Stay safe.`;
  }

  private async sendSingleSMS(phoneNumber: string, message: string): Promise<any> {
    // Check if environment variables are set
    if (!this.twilioAccountSid || !this.twilioAuthToken || !this.twilioPhoneNumber) {
      throw new Error('Twilio credentials not configured. Please check environment variables.');
    }

    // Using Twilio REST API
    const url = `https://api.twilio.com/2010-04-01/Accounts/${this.twilioAccountSid}/Messages.json`;
    
    const body = new URLSearchParams({
      To: phoneNumber,
      From: this.twilioPhoneNumber,
      Body: message
    });

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${btoa(`${this.twilioAccountSid}:${this.twilioAuthToken}`)}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: body
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`Twilio API error: ${response.status} - ${errorData}`);
    }

    const result = await response.json();
    console.log('📱 Twilio response:', result.sid);
    console.log('📋 Message status:', result.status);
    console.log('📞 From:', result.from, 'To:', result.to);
    
    // Check if message failed
    if (result.error_code) {
      console.error('❌ Twilio error:', result.error_code, result.error_message);
      throw new Error(`SMS failed: ${result.error_message}`);
    }
    
    return result;
  }

  // Method to validate Twilio configuration
  async validateConfiguration(): Promise<{ valid: boolean; error?: string }> {
    try {
      if (!this.twilioAccountSid || !this.twilioAuthToken || !this.twilioPhoneNumber) {
        return {
          valid: false,
          error: 'Missing Twilio environment variables'
        };
      }

      // Test API connection by fetching account info
      const url = `https://api.twilio.com/2010-04-01/Accounts/${this.twilioAccountSid}.json`;
      const response = await fetch(url, {
        headers: {
          'Authorization': `Basic ${btoa(`${this.twilioAccountSid}:${this.twilioAuthToken}`)}`
        }
      });

      if (response.ok) {
        return { valid: true };
      } else {
        return {
          valid: false,
          error: `Invalid Twilio credentials: ${response.status}`
        };
      }
    } catch (error) {
      return {
        valid: false,
        error: `Configuration validation failed: ${error}`
      };
    }
  }

  // Method to check specific message status
  async checkMessageStatus(messageSid: string): Promise<any> {
    try {
      const url = `https://api.twilio.com/2010-04-01/Accounts/${this.twilioAccountSid}/Messages/${messageSid}.json`;
      const response = await fetch(url, {
        headers: {
          'Authorization': `Basic ${btoa(`${this.twilioAccountSid}:${this.twilioAuthToken}`)}`
        }
      });

      if (response.ok) {
        const messageDetails = await response.json();
        console.log('📋 Message Details:', {
          sid: messageDetails.sid,
          status: messageDetails.status,
          to: messageDetails.to,
          from: messageDetails.from,
          body: messageDetails.body,
          error_code: messageDetails.error_code,
          error_message: messageDetails.error_message,
          date_sent: messageDetails.date_sent
        });
        return messageDetails;
      } else {
        console.error('Failed to fetch message status:', response.status);
        return null;
      }
    } catch (error) {
      console.error('Error checking message status:', error);
      return null;
    }
  }
}