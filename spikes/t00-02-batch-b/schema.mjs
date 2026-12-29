import { pgSchema, text, boolean, timestamp } from 'drizzle-orm/pg-core';
const auth = pgSchema('identity_auth');
const ts = name => timestamp(name, { withTimezone: true, mode: 'date' });
export const user = auth.table('user', {
  id: text().primaryKey(), name: text().notNull(), email: text().notNull().unique(),
  emailVerified: boolean('email_verified').notNull(), image: text(),
  createdAt: ts('created_at').notNull(), updatedAt: ts('updated_at').notNull()
});
export const session = auth.table('session', {
  id: text().primaryKey(), token: text().notNull().unique(), expiresAt: ts('expires_at').notNull(),
  createdAt: ts('created_at').notNull(), updatedAt: ts('updated_at').notNull(),
  ipAddress: text('ip_address'), userAgent: text('user_agent'),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' })
});
export const account = auth.table('account', {
  id: text().primaryKey(), accountId: text('account_id').notNull(), providerId: text('provider_id').notNull(),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('access_token'), refreshToken: text('refresh_token'), idToken: text('id_token'),
  accessTokenExpiresAt: ts('access_token_expires_at'), refreshTokenExpiresAt: ts('refresh_token_expires_at'),
  scope: text(), password: text(), createdAt: ts('created_at').notNull(), updatedAt: ts('updated_at').notNull()
});
export const verification = auth.table('verification', {
  id: text().primaryKey(), identifier: text().notNull(), value: text().notNull(),
  expiresAt: ts('expires_at').notNull(), createdAt: ts('created_at').notNull(), updatedAt: ts('updated_at').notNull()
});
export const authSchema = { user, session, account, verification };
const data = pgSchema('periodt');
export const profiles = data.table('profiles', {
  id: text().primaryKey(), kind: text().notNull()
});
export const privateRecords = data.table('private_records', {
  id: text().primaryKey(), ownerId: text('owner_id').notNull(), marker: text().notNull()
});
export const projections = data.table('projections', {
  ownerId: text('owner_id').notNull(), category: text().notNull(), marker: text().notNull()
});
