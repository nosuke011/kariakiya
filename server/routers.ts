import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { getAllProperties, getPropertyById, createProperty, updateProperty, deleteProperty, getPropertyImages, addPropertyImage } from "./db";
import { storagePut } from "./storage";
import { makeRequest } from "./_core/map";
import { TRPCError } from "@trpc/server";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  /**
   * 物件関連のルーター
   */
  properties: router({
    /**
     * 全物件を取得
     * 認証済みユーザーでない場合、public のみを返す
     */
    list: publicProcedure.query(async ({ ctx }) => {
      const props = await getAllProperties();
      // 認証済みユーザーでない場合、public のみをフィルタ
      const isVerified = ctx.user?.isVerified === "true";
      const filteredProps = isVerified ? props : props.filter(p => p.visibility === "public");
      
      // 各物件の画像を取得
      const propsWithImages = await Promise.all(
        filteredProps.map(async (prop) => {
          const images = await getPropertyImages(prop.id);
          return {
            ...prop,
            images,
          };
        })
      );
      return propsWithImages;
    }),

    /**
     * 物件詳細を取得
     * 認証済みユーザーでない場合、verified_only の物件は詳細を返さない
     */
    getById: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input, ctx }) => {
        const prop = await getPropertyById(input.id);
        if (!prop) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Property not found" });
        }
        
        // 認証済みユーザーでない場合、verified_only の物件は詳細を返さない
        const isVerified = ctx.user?.isVerified === "true";
        if (prop.visibility === "verified_only" && !isVerified) {
          throw new TRPCError({ code: "FORBIDDEN", message: "You do not have permission to view this property" });
        }
        
        const images = await getPropertyImages(prop.id);
        return { ...prop, images };
      }),

    /**
     * 物件を投稿（認証ユーザーのみ）
     */
    create: protectedProcedure
      .input(
        z.object({
          address: z.string().min(1),
          description: z.string().optional(),
          category: z.enum(["vacant", "abandoned", "deteriorated", "other"]),
          latitude: z.number(),
          longitude: z.number(),
          visibility: z.enum(["public", "verified_only"]).optional(),
          images: z.array(z.string()).optional(), // base64 or data URLs
        })
      )
      .mutation(async ({ input, ctx }) => {
        // 物件を作成
        const result = await createProperty({
          userId: ctx.user.id,
          address: input.address,
          description: input.description,
          category: input.category,
          latitude: input.latitude,
          longitude: input.longitude,
          visibility: input.visibility || "public",
        });

        const propertyId = (result as any).insertId || (result as any)[0]?.id || Math.random();

        // 画像をアップロード
        if (input.images && input.images.length > 0) {
          for (let i = 0; i < input.images.length; i++) {
            const imageData = input.images[i];
            // base64またはdata URLをBufferに変換
            let buffer: Buffer;
            if (imageData.startsWith("data:")) {
              const base64 = imageData.split(",")[1];
              buffer = Buffer.from(base64, "base64");
            } else {
              buffer = Buffer.from(imageData, "base64");
            }

            const fileKey = `properties/${propertyId}/${ctx.user.id}-${Date.now()}-${i}.jpg`;
            const { url } = await storagePut(fileKey, buffer, "image/jpeg");

            await addPropertyImage({
              propertyId: propertyId as number,
              imageUrl: url,
              fileKey,
            });
          }
        }

        return { id: propertyId as number, success: true };
      }),

    /**
     * 物件を更新（投稿者のみ）
     */
    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          address: z.string().optional(),
          description: z.string().optional(),
          category: z.enum(["vacant", "abandoned", "deteriorated", "other"]).optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const prop = await getPropertyById(input.id);
        if (!prop) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Property not found" });
        }

        if (prop.userId !== ctx.user.id) {
          throw new TRPCError({ code: "FORBIDDEN", message: "You can only update your own properties" });
        }

        await updateProperty(input.id, {
          address: input.address,
          description: input.description,
          category: input.category,
        });

        return { success: true };
      }),

    /**
     * 物件を削除（投稿者のみ）
     */
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        const prop = await getPropertyById(input.id);
        if (!prop) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Property not found" });
        }

        if (prop.userId !== ctx.user.id) {
          throw new TRPCError({ code: "FORBIDDEN", message: "You can only delete your own properties" });
        }

        await deleteProperty(input.id);
        return { success: true };
      }),
  }),

  /**
   * Geocoding関連のルーター
   */
  geocoding: router({
    /**
     * 住所から座標を取得
     */
    geocodeAddress: publicProcedure
      .input(z.object({ address: z.string().min(1) }))
      .mutation(async ({ input }) => {
        try {
          const response = await makeRequest(
            `/maps/api/geocode/json?address=${encodeURIComponent(input.address)}&region=JP`
          );

          const data = response as any;

          if (data.status === "OK" && data.results.length > 0) {
            const location = data.results[0].geometry.location;
            return {
              success: true,
              latitude: location.lat,
              longitude: location.lng,
              formattedAddress: data.results[0].formatted_address,
            };
          } else {
            throw new TRPCError({
              code: "NOT_FOUND",
              message: "Address not found",
            });
          }
        } catch (error) {
          console.error("Geocoding error:", error);
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to geocode address",
          });
        }
      }),
  }),
});

// 管理者用: ユーザーを認証済みにしたり、認証を取り消す
// 注意: これらの機能は管理画面で実装する必要があります
// TODO: 管理画面を実装して、下記のルーターを有効化してください
/*
export const appRouter = router({
  ...,
  admin: router({
    users: router({
      verify: adminProcedure
        .input(z.object({ userId: z.number() }))
        .mutation(async ({ input }) => {
          // ユーザーを認証済みに設定
          // UPDATE users SET isVerified = 'true' WHERE id = ?
        }),
      unverify: adminProcedure
        .input(z.object({ userId: z.number() }))
        .mutation(async ({ input }) => {
          // ユーザーを未認証に設定
          // UPDATE users SET isVerified = 'false' WHERE id = ?
        }),
    }),
  }),
});
*/

export type AppRouter = typeof appRouter;
