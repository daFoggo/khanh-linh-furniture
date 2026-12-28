CREATE TABLE "category" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "category_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"position" smallint NOT NULL,
	"tint" text,
	"shape" text,
	"shape_active" text,
	CONSTRAINT "category_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "colour" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "colour_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"product_id" integer NOT NULL,
	"name" text NOT NULL,
	"hex" char(7) NOT NULL,
	"hue" text,
	"position" smallint NOT NULL,
	CONSTRAINT "colour_name_once" UNIQUE("product_id","name"),
	CONSTRAINT "colour_of_product" UNIQUE("product_id","id"),
	CONSTRAINT "colour_hex" CHECK ("colour"."hex" ~ '^#[0-9a-f]{6}$')
);
--> statement-breakpoint
CREATE TABLE "faq" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "faq_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"question" text NOT NULL,
	"answer" text NOT NULL,
	"position" smallint NOT NULL,
	"hidden_at" timestamp with time zone,
	"version" integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "photo" (
	"id" char(32) PRIMARY KEY NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"transparent" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "photo_size_positive" CHECK ("photo"."width" > 0 and "photo"."height" > 0)
);
--> statement-breakpoint
CREATE TABLE "product" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "product_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"category_id" integer NOT NULL,
	"material" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"specs" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"custom_size" boolean DEFAULT false NOT NULL,
	"best_seller" boolean DEFAULT false NOT NULL,
	"wide" boolean DEFAULT false NOT NULL,
	"hanging" boolean DEFAULT false NOT NULL,
	"tile_scale" smallint NOT NULL,
	"position" integer NOT NULL,
	"published_at" timestamp with time zone,
	"hidden_at" timestamp with time zone,
	"version" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "product_slug_unique" UNIQUE("slug"),
	CONSTRAINT "product_tile_scale" CHECK ("product"."tile_scale" between 10 and 100)
);
--> statement-breakpoint
CREATE TABLE "product_photo" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "product_photo_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"product_id" integer NOT NULL,
	"colour_id" integer,
	"photo_id" char(32) NOT NULL,
	"role" text NOT NULL,
	"position" smallint NOT NULL,
	"alt" text NOT NULL,
	"focus_x" smallint DEFAULT 50 NOT NULL,
	"focus_y" smallint DEFAULT 50 NOT NULL,
	"box" jsonb,
	CONSTRAINT "product_photo_role_known" CHECK ("product_photo"."role" in ('main', 'extra')),
	CONSTRAINT "product_photo_focus" CHECK ("product_photo"."focus_x" between 0 and 100 and "product_photo"."focus_y" between 0 and 100)
);
--> statement-breakpoint
CREATE TABLE "promotion" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "promotion_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"percent" smallint NOT NULL,
	"starts_on" date NOT NULL,
	"ends_on" date NOT NULL,
	"hidden_at" timestamp with time zone,
	"version" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "promotion_percent" CHECK ("promotion"."percent" between 1 and 90),
	CONSTRAINT "promotion_dates_in_order" CHECK ("promotion"."ends_on" >= "promotion"."starts_on")
);
--> statement-breakpoint
CREATE TABLE "promotion_product" (
	"promotion_id" integer NOT NULL,
	"product_id" integer NOT NULL,
	CONSTRAINT "promotion_product_promotion_id_product_id_pk" PRIMARY KEY("promotion_id","product_id")
);
--> statement-breakpoint
CREATE TABLE "revision" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "revision_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"entity" text NOT NULL,
	"entity_id" integer NOT NULL,
	"version" integer NOT NULL,
	"data" jsonb NOT NULL,
	"user_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "room" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "room_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"photo_id" char(32) NOT NULL,
	"alt" text NOT NULL,
	"focus_x" smallint DEFAULT 50 NOT NULL,
	"focus_y" smallint DEFAULT 50 NOT NULL,
	"position" smallint NOT NULL,
	"hidden_at" timestamp with time zone,
	"version" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "room_slug_unique" UNIQUE("slug"),
	CONSTRAINT "room_focus" CHECK ("room"."focus_x" between 0 and 100 and "room"."focus_y" between 0 and 100)
);
--> statement-breakpoint
CREATE TABLE "room_product" (
	"room_id" integer NOT NULL,
	"product_id" integer NOT NULL,
	"in_photo" boolean NOT NULL,
	"position" smallint NOT NULL,
	CONSTRAINT "room_product_room_id_product_id_pk" PRIMARY KEY("room_id","product_id")
);
--> statement-breakpoint
CREATE TABLE "setting" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "showroom" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "showroom_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"address" text NOT NULL,
	"position" smallint NOT NULL,
	"hidden_at" timestamp with time zone,
	"version" integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "size" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "size_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"product_id" integer NOT NULL,
	"name" text NOT NULL,
	"width" smallint NOT NULL,
	"depth" smallint NOT NULL,
	"height" smallint NOT NULL,
	"position" smallint NOT NULL,
	CONSTRAINT "size_name_once" UNIQUE("product_id","name"),
	CONSTRAINT "size_of_product" UNIQUE("product_id","id"),
	CONSTRAINT "size_positive" CHECK ("size"."width" > 0 and "size"."depth" > 0 and "size"."height" > 0)
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "user_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"email" text NOT NULL,
	"name" text NOT NULL,
	"role" text NOT NULL,
	"password_hash" text NOT NULL,
	"disabled_at" timestamp with time zone,
	CONSTRAINT "user_email_unique" UNIQUE("email"),
	CONSTRAINT "user_role_known" CHECK ("user"."role" in ('owner', 'staff')),
	CONSTRAINT "user_email_lowercase" CHECK ("user"."email" = lower("user"."email"))
);
--> statement-breakpoint
CREATE TABLE "variant" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "variant_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"product_id" integer NOT NULL,
	"colour_id" integer,
	"size_id" integer NOT NULL,
	"price" integer NOT NULL,
	"stock" text NOT NULL,
	"lead_days_min" smallint,
	"lead_days_max" smallint,
	CONSTRAINT "variant_pair_once" UNIQUE NULLS NOT DISTINCT("product_id","size_id","colour_id"),
	CONSTRAINT "variant_price_whole_thousands" CHECK ("variant"."price" >= 1000 and "variant"."price" % 1000 = 0),
	CONSTRAINT "variant_stock_known" CHECK ("variant"."stock" in ('in-stock', 'made-to-order', 'sold-out')),
	CONSTRAINT "variant_lead_days" CHECK (case when "variant"."stock" = 'made-to-order' then "variant"."lead_days_min" is not null and "variant"."lead_days_max" is not null and "variant"."lead_days_min" > 0 and "variant"."lead_days_max" >= "variant"."lead_days_min" else "variant"."lead_days_min" is null and "variant"."lead_days_max" is null end)
);
--> statement-breakpoint
ALTER TABLE "colour" ADD CONSTRAINT "colour_product_id_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."product"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product" ADD CONSTRAINT "product_category_id_category_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."category"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_photo" ADD CONSTRAINT "product_photo_product_id_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."product"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_photo" ADD CONSTRAINT "product_photo_photo_id_photo_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."photo"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_photo" ADD CONSTRAINT "product_photo_product_id_colour_id_colour_product_id_id_fk" FOREIGN KEY ("product_id","colour_id") REFERENCES "public"."colour"("product_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "promotion_product" ADD CONSTRAINT "promotion_product_promotion_id_promotion_id_fk" FOREIGN KEY ("promotion_id") REFERENCES "public"."promotion"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "promotion_product" ADD CONSTRAINT "promotion_product_product_id_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."product"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "revision" ADD CONSTRAINT "revision_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "room" ADD CONSTRAINT "room_photo_id_photo_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."photo"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "room_product" ADD CONSTRAINT "room_product_room_id_room_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."room"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "room_product" ADD CONSTRAINT "room_product_product_id_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."product"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "size" ADD CONSTRAINT "size_product_id_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."product"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "variant" ADD CONSTRAINT "variant_product_id_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."product"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "variant" ADD CONSTRAINT "variant_product_id_colour_id_colour_product_id_id_fk" FOREIGN KEY ("product_id","colour_id") REFERENCES "public"."colour"("product_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "variant" ADD CONSTRAINT "variant_product_id_size_id_size_product_id_id_fk" FOREIGN KEY ("product_id","size_id") REFERENCES "public"."size"("product_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "product_category_id_index" ON "product" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "product_photo_product_id_index" ON "product_photo" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "product_photo_photo_id_index" ON "product_photo" USING btree ("photo_id");--> statement-breakpoint
CREATE INDEX "product_photo_colour_id_index" ON "product_photo" USING btree ("colour_id");--> statement-breakpoint
CREATE INDEX "promotion_product_product_id_index" ON "promotion_product" USING btree ("product_id");--> statement-breakpoint
CREATE UNIQUE INDEX "revision_entity_entity_id_version_index" ON "revision" USING btree ("entity","entity_id","version");--> statement-breakpoint
CREATE INDEX "revision_user_id_index" ON "revision" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "room_photo_id_index" ON "room" USING btree ("photo_id");--> statement-breakpoint
CREATE INDEX "room_product_product_id_index" ON "room_product" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "variant_colour_id_index" ON "variant" USING btree ("colour_id");--> statement-breakpoint
CREATE INDEX "variant_size_id_index" ON "variant" USING btree ("size_id");