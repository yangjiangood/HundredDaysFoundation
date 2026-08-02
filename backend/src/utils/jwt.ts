import jwt from 'jsonwebtoken';
import { config } from '../config';

export interface JwtPayload {
  userId: number;
  username: string;
}

// 签发 JWT（有效期 7 天）
export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, config.jwtSecret!, { expiresIn: config.jwtExpires });
}

// 验证 JWT，失败抛异常（由调用方捕获）
export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, config.jwtSecret!) as JwtPayload;
}
