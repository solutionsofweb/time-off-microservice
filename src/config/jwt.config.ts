export interface JwtConfig {
  secret: string;
  expiresIn: string;
}

export const jwtConfig = (): JwtConfig => ({
  secret: process.env.JWT_SECRET || 'default-secret-change-in-production',
  expiresIn: process.env.JWT_EXPIRATION || '24h',
});

export default jwtConfig;
