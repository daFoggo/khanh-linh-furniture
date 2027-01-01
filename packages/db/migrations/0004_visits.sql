CREATE TABLE "visit" (
	"at" timestamp with time zone NOT NULL,
	"visitor" bigint NOT NULL,
	"kind" text NOT NULL,
	"path" text NOT NULL,
	"products" integer[] NOT NULL,
	"device" text NOT NULL,
	"source" text,
	"utm_source" text,
	"utm_campaign" text,
	CONSTRAINT "visit_kind_known" CHECK ("visit"."kind" in ('view', 'quick', 'zalo')),
	CONSTRAINT "visit_device_known" CHECK ("visit"."device" in ('phone', 'tablet', 'desktop'))
);
--> statement-breakpoint
CREATE TABLE "visit_day" (
	"day" date NOT NULL,
	"part" text NOT NULL,
	"key" text NOT NULL,
	"visitors" integer NOT NULL,
	"views" integer NOT NULL,
	"asks" integer NOT NULL,
	CONSTRAINT "visit_day_day_part_key_pk" PRIMARY KEY("day","part","key"),
	CONSTRAINT "visit_day_part_known" CHECK ("visit_day"."part" in ('total', 'path', 'product', 'source', 'device', 'funnel'))
);
--> statement-breakpoint
CREATE TABLE "visit_salt" (
	"day" date PRIMARY KEY NOT NULL,
	"salt" text NOT NULL
);
--> statement-breakpoint
CREATE INDEX "visit_at_index" ON "visit" USING btree ("at");