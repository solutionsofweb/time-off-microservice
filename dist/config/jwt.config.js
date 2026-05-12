"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.jwtConfig = void 0;
const jwtConfig = () => ({
    secret: process.env.JWT_SECRET || 'default-secret-change-in-production',
    expiresIn: process.env.JWT_EXPIRATION || '24h',
});
exports.jwtConfig = jwtConfig;
exports.default = exports.jwtConfig;
//# sourceMappingURL=jwt.config.js.map