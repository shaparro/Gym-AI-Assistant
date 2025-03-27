import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getDb } from './db';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

export async function hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 10);
}

export async function comparePasswords(password: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(password, hashedPassword);
}

export function generateToken(userId: number): string {
    return jwt.sign({ sub: userId }, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): { sub: number } | null {
    try {
        const decoded = jwt.verify(token, JWT_SECRET) as jwt.JwtPayload;
        return { sub: Number(decoded.sub) };
    } catch (error) {
        return null;
    }
}

export function createUser(username: string, password: string): { id: number } {
    const db = getDb();

    // Hash the password
    const hashedPassword = bcrypt.hashSync(password, 10);

    // Insert the new user
    return db.createUser(username, hashedPassword);
}

export function authenticateUser(username: string, password: string): { userId: number; token: string } | null {
    const db = getDb();

    // Find the user
    const user = db.getUserByUsername(username);

    // If no user found or password doesn't match
    if (!user || !bcrypt.compareSync(password, user.password)) {
        return null;
    }

    // Generate JWT token
    const token = generateToken(user.id);

    return { userId: user.id, token };
} 