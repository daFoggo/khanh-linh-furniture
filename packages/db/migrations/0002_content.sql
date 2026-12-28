CREATE EXTENSION IF NOT EXISTS unaccent;--> statement-breakpoint
ALTER TABLE "revision" ADD COLUMN "action" text;--> statement-breakpoint
UPDATE "revision" SET "action" = CASE WHEN "version" = 1 THEN 'created' ELSE 'saved' END;--> statement-breakpoint
ALTER TABLE "revision" ALTER COLUMN "action" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "setting" ADD COLUMN "id" integer NOT NULL GENERATED ALWAYS AS IDENTITY (sequence name "setting_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1);--> statement-breakpoint
ALTER TABLE "setting" ADD CONSTRAINT "setting_id_unique" UNIQUE("id");--> statement-breakpoint
ALTER TABLE "revision" ADD CONSTRAINT "revision_entity_known" CHECK ("revision"."entity" in ('product', 'room', 'promotion', 'faq', 'showroom', 'setting'));--> statement-breakpoint
ALTER TABLE "revision" ADD CONSTRAINT "revision_action_known" CHECK ("revision"."action" in ('created', 'saved', 'hidden', 'shown', 'published', 'restored'));--> statement-breakpoint
INSERT INTO "category" ("slug", "name", "position", "tint", "shape", "shape_active") VALUES
	('sofa', 'Sofa', 0, 'sky', 'cookie4', 'cookie6'),
	('ghe', 'Ghế', 1, 'blush', 'clover', 'cookie4'),
	('ban', 'Bàn', 2, 'leaf', 'circle', 'sunny'),
	('giuong', 'Giường', 3, 'sky', 'pentagon', 'cookie6'),
	('tu', 'Tủ', 4, 'blush', 'gem', 'clover'),
	('den', 'Đèn', 5, 'leaf', 'flower', 'cookie12'),
	('khac', 'Khác', 6, NULL, NULL, NULL)
ON CONFLICT ("slug") DO NOTHING;
