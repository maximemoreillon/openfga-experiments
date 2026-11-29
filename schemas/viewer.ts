import Type from "typebox";
import { ItemParams } from "./item.ts";

export const ViewerParams = Type.Object({
  _id: ItemParams.properties._id,
  user_id: Type.String({ pattern: "^[A-Za-z0-9_-]+$" }),
});
