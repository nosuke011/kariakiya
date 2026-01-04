import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, decimal } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  /** ユーザーが認証済み（選ばれた人）かどうか */
  isVerified: mysqlEnum("isVerified", ["true", "false"]).default("false").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * 空き家物件テーブル
 * 地図上に表示される物件情報を管理
 */
export const properties = mysqlTable("properties", {
  id: int("id").autoincrement().primaryKey(),
  /** 投稿者のユーザーID */
  userId: int("userId").notNull(),
  /** 物件の住所 */
  address: varchar("address", { length: 255 }).notNull(),
  /** 物件の説明・備考 */
  description: text("description"),
  /** 物件のカテゴリー（空き家、廃墟など） */
  category: mysqlEnum("category", ["vacant", "abandoned", "deteriorated", "other"]).default("vacant").notNull(),
  /** 緯度 */
  latitude: decimal("latitude", { precision: 10, scale: 8 }).notNull(),
  /** 経度 */
  longitude: decimal("longitude", { precision: 11, scale: 8 }).notNull(),
  /** 物件の表示レベル（public: 誰でも見える、verified_only: 認証済みユーザーのみ） */
  visibility: mysqlEnum("visibility", ["public", "verified_only"]).default("public").notNull(),
  /** 投稿日時 */
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  /** 更新日時 */
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Property = typeof properties.$inferSelect;
export type InsertProperty = typeof properties.$inferInsert;

/**
 * 物件画像テーブル
 * 各物件に複数の画像を紐付け
 */
export const propertyImages = mysqlTable("propertyImages", {
  id: int("id").autoincrement().primaryKey(),
  /** 物件ID */
  propertyId: int("propertyId").notNull(),
  /** S3に保存された画像のURL */
  imageUrl: text("imageUrl").notNull(),
  /** S3上のファイルキー */
  fileKey: varchar("fileKey", { length: 255 }).notNull(),
  /** 画像アップロード日時 */
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type PropertyImage = typeof propertyImages.$inferSelect;
export type InsertPropertyImage = typeof propertyImages.$inferInsert;
