import { type Static, Type } from "typebox";

export const Item = Type.Object({
  name: Type.String(),
});

export type ItemType = Static<typeof Item>;

export const ItemParams = Type.Object({
  _id: Type.String({ pattern: "^[0-9a-fA-F]{24}$" }), // a valid ObjectId
});
