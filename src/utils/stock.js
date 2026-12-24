// A product without stock records cannot be ordered either.
export const isSoldOut = (product) => !product.inventory?.some(({ stock }) => stock > 0);
