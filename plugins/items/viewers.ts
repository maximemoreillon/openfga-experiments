import openFga from "../../openfga/client.ts";
import requirePermission from "../../utils/requirePermission.ts";
import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";
import { ViewerParams } from "../../schemas/viewer.ts";
import { PaginationQuery } from "../../schemas/pagination.ts";
import { ItemParams } from "../../schemas/item.ts";
import {
  ClientWriteRequestOnDuplicateWrites,
  ClientWriteRequestOnMissingDeletes,
} from "@openfga/sdk";

const routes: FastifyPluginAsyncTypebox = async (fastify) => {
  fastify.addHook("preHandler", requirePermission("can_share", "item"));

  fastify.get(
    "/",
    { schema: { params: ItemParams, querystring: PaginationQuery } },
    async (request) => {
      const {
        params: { _id },
        query: { pageSize = 50, continuationToken },
      } = request;

      const { tuples, continuation_token } = await openFga.read(
        { object: `item:${_id}`, relation: "viewer" },
        { pageSize, ...(continuationToken && { continuationToken }) },
      );

      return { tuples, continuation_token };
    },
  );

  fastify.put(
    "/:user_id",
    { schema: { params: ViewerParams } },
    async (request) => {
      const {
        params: { _id, user_id },
      } = request;

      return await openFga.write(
        {
          writes: [
            {
              user: `user:${user_id}`,
              object: `item:${_id}`,
              relation: "viewer",
            },
          ],
        },
        {
          conflict: {
            onDuplicateWrites: ClientWriteRequestOnDuplicateWrites.Ignore,
          },
        },
      );
    },
  );

  fastify.delete(
    "/:user_id",
    { schema: { params: ViewerParams } },
    async (request) => {
      const {
        params: { _id, user_id },
      } = request;

      return await openFga.write(
        {
          deletes: [
            {
              user: `user:${user_id}`,
              object: `item:${_id}`,
              relation: "viewer",
            },
          ],
        },
        {
          conflict: {
            onMissingDeletes: ClientWriteRequestOnMissingDeletes.Ignore,
          },
        },
      );
    },
  );
};

export default routes;
