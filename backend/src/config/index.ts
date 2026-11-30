import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  corsOrigin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : ['http://localhost:5173', 'http://localhost:3000'],
  
  databaseUrl: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/realestate3d?schema=public',
  
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET || 'real_estate_3d_super_secret_jwt_access_key_2026_xyz',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'real_estate_3d_super_secret_jwt_refresh_key_2026_abc',
    accessExpiry: process.env.JWT_ACCESS_EXPIRY || '15m',
    refreshExpiry: process.env.JWT_REFRESH_EXPIRY || '7d',
  },
  
  whatsapp: {
    apiVersion: process.env.WHATSAPP_API_VERSION || 'v21.0',
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || '109283746501928',
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN || 'EAAX_sample_token',
    verifyToken: process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || 'plot_advisor_wh_verify_secret_2026',
    developerPhone: process.env.DEVELOPER_NOTIFICATION_PHONE || '+919876543210'
  },
  
  storage: {
    provider: (process.env.STORAGE_PROVIDER as 'local' | 'cloudinary' | 's3') || 'local',
    cloudinary: {
      cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
      apiKey: process.env.CLOUDINARY_API_KEY || '',
      apiSecret: process.env.CLOUDINARY_API_SECRET || ''
    },
    s3: {
      bucket: process.env.AWS_S3_BUCKET || '',
      region: process.env.AWS_REGION || 'ap-south-1',
      accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || ''
    }
  }
};
