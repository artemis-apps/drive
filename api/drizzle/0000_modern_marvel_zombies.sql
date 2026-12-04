CREATE TABLE `app_keys` (
	`kid` text PRIMARY KEY NOT NULL,
	`private_jwk` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `app_sessions` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`account_email` text NOT NULL,
	`account_name` text NOT NULL,
	`account_avatar` text NOT NULL,
	`account_locale` text DEFAULT 'en' NOT NULL,
	`permissions` text NOT NULL,
	`id_token` text NOT NULL,
	`sid` text NOT NULL,
	`access_token` text NOT NULL,
	`refresh_token` text,
	`access_token_expires_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `app_sessions_expires_at_index` ON `app_sessions` (`expires_at`);--> statement-breakpoint
CREATE INDEX `app_sessions_sid_index` ON `app_sessions` (`sid`);--> statement-breakpoint
CREATE TABLE `app_sign_in_attempts` (
	`state` text PRIMARY KEY NOT NULL,
	`code_verifier` text NOT NULL,
	`return_path` text NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `drive_items` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`name` text NOT NULL,
	`name_key` text NOT NULL,
	`parent_id` text,
	`path` text NOT NULL,
	`owner_id` text NOT NULL,
	`file_id` text,
	`thumbnail_file_id` text,
	`content_type` text,
	`size` integer,
	`in_trash` integer DEFAULT false NOT NULL,
	`trashed_at` integer,
	`trashed_by_account_id` text,
	`created_by_account_id` text NOT NULL,
	`created_by_app_id` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `drive_items_owner_parent_index` ON `drive_items` (`owner_id`,`parent_id`);--> statement-breakpoint
CREATE INDEX `drive_items_parent_index` ON `drive_items` (`parent_id`);--> statement-breakpoint
CREATE INDEX `drive_items_path_index` ON `drive_items` (`path`);--> statement-breakpoint
CREATE INDEX `drive_items_owner_trashed_index` ON `drive_items` (`owner_id`,`trashed_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `drive_items_name_in_folder_index` ON `drive_items` (`parent_id`,`name_key`) WHERE "drive_items"."in_trash" = 0 and "drive_items"."parent_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX `drive_items_name_at_top_index` ON `drive_items` (`owner_id`,`name_key`) WHERE "drive_items"."in_trash" = 0 and "drive_items"."parent_id" is null;