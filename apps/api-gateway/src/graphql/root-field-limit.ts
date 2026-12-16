import { GraphQLError, ValidationRule } from 'graphql';

/** Frontend mengirim paling banyak satu halaman alias lamaranLengkap per request. */
export const MAX_ROOT_FIELDS = 30;

/** Menolak query dengan terlalu banyak field/alias akar: tanpa ini satu request publik bisa memicu ratusan panggilan ke service. */
export const rootFieldLimit: ValidationRule = (context) => {
  let count = 0;
  return {
    Field(node) {
      if (context.getParentType() !== context.getSchema().getQueryType()) return;
      if (++count === MAX_ROOT_FIELDS + 1) {
        context.reportError(new GraphQLError(`Maksimal ${MAX_ROOT_FIELDS} field akar per query`, { nodes: node }));
      }
    },
  };
};
