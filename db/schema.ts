import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";
export const accounts = sqliteTable("accounts", {
  id: text("id").primaryKey(),
  username: text("username").notNull().unique(),
  nickname: text("nickname").notNull(),
  salt: text("salt").notNull(),
  passwordHash: text("password_hash").notNull(),
  link: text("link").notNull().unique(),
  createdAt: integer("created_at").notNull(),
});
export const sessions = sqliteTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  accountId: text("account_id").notNull().references(() => accounts.id, {onDelete:"cascade"}),
  expiresAt: integer("expires_at").notNull(),
});
export const notes = sqliteTable("notes", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull().references(() => accounts.id, {onDelete:"cascade"}),
  sender: text("sender").notNull(),
  body: text("body").notNull(),
  createdAt: integer("created_at").notNull(),
}, t => [index("notes_account_created").on(t.accountId,t.createdAt)]);
export const limits = sqliteTable("rate_limits",{
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  expiresAt: integer("expires_at").notNull(),
});
