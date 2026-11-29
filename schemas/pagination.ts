import Type from "typebox";

export const PaginationQuery = Type.Object({
  pageSize: Type.Optional(Type.Integer({ minimum: 1, maximum: 100 })),
  continuationToken: Type.Optional(Type.String()),
});
