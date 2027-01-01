CREATE TABLE "post" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "post_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"summary" text NOT NULL,
	"cover_photo_id" char(32),
	"cover_alt" text,
	"cover_focus_x" smallint DEFAULT 50 NOT NULL,
	"cover_focus_y" smallint DEFAULT 50 NOT NULL,
	"content" jsonb NOT NULL,
	"published_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"hidden_at" timestamp with time zone,
	"version" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "post_slug_unique" UNIQUE("slug"),
	CONSTRAINT "post_published_has_cover" CHECK ("post"."published_at" is null or "post"."cover_photo_id" is not null),
	CONSTRAINT "post_cover_has_alt" CHECK (("post"."cover_photo_id" is null) = ("post"."cover_alt" is null)),
	CONSTRAINT "post_cover_focus" CHECK ("post"."cover_focus_x" between 0 and 100 and "post"."cover_focus_y" between 0 and 100)
);
--> statement-breakpoint
ALTER TABLE "revision" DROP CONSTRAINT "revision_entity_known";--> statement-breakpoint
ALTER TABLE "post" ADD CONSTRAINT "post_cover_photo_id_photo_id_fk" FOREIGN KEY ("cover_photo_id") REFERENCES "public"."photo"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "post_cover_photo_id_index" ON "post" USING btree ("cover_photo_id");--> statement-breakpoint
ALTER TABLE "revision" ADD CONSTRAINT "revision_entity_known" CHECK ("revision"."entity" in ('product', 'room', 'promotion', 'faq', 'showroom', 'setting', 'post'));