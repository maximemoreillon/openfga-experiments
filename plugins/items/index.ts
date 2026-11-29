import viewers from "./viewers.ts";
import openFga from "../../openfga/client.ts";
import { Item, ItemParams } from "../../schemas/item.ts";
import { ObjectId } from "@fastify/mongodb";
import requirePermission from "../../utils/requirePermission.ts";
import readAllTuples from "../../utils/readAllTuples.ts";
import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";

const routes: FastifyPluginAsyncTypebox = async (fastify) => {
  if (!fastify.mongo.db) throw new Error("MongoDB unavailable");

  fastify.register(viewers, { prefix: "/:_id/viewers" });

  const collection = fastify.mongo.db.collection("items");

  fastify.post("/", { schema: { body: Item } }, async (request, reply) => {
    const {
      user,
      body: { name },
    } = request;

    const { insertedId } = await collection.insertOne({ name });

    try {
      await openFga.write({
        writes: [
          {
            user: `user:${user}`,
            relation: "owner",
            object: `item:${insertedId.toString()}`,
          },
        ],
      });
    } catch (error: any) {
      await collection.deleteOne({ _id: insertedId });
      return reply.code(500).send({
        statusCode: 500,
        error: "FGA error",
        message: error.message,
      });
    }

    return { insertedId };
  });

  fastify.get("/", async (request) => {
    const { user } = request;

    const { objects } = await openFga.listObjects({
      user: `user:${user}`,
      relation: "can_view",
      type: "item",
    });
    const ids = objects.map((o) => new ObjectId(o.replace("item:", "")));
    return await collection.find({ _id: { $in: ids } }).toArray();
  });

  fastify.get(
    "/:_id",
    {
      preHandler: requirePermission("can_view", "item"),
      schema: { params: ItemParams },
    },
    async (request, reply) => {
      const { _id } = request.params;

      return await collection.findOne({ _id: new ObjectId(_id) });
    },
  );

  fastify.delete(
    "/:_id",
    {
      preHandler: requirePermission("can_delete", "item"),
      schema: { params: ItemParams },
    },

    async (request) => {
      const { _id } = request.params;

      await collection.deleteOne({ _id: new ObjectId(_id) });

      // Delete all tuples
      const tuples = await readAllTuples({ object: `item:${_id}` });
      const keys = tuples.map((t) => t.key);
      for (let i = 0; i < keys.length; i += 100) {
        await openFga.deleteTuples(keys.slice(i, i + 100));
      }

      return { _id };
    },
  );
};

export default routes;
