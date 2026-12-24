import React, { useEffect, useRef, useState } from 'react';
import styles from './AddProductPage.module.css';
import { resizedImage } from '../../utils/images.js';

// Vercel, which hosts the backend, refuses requests over about 4.5 MB in total.
const MAX_UPLOAD_MB = 4;

const toFormValues = (product) => ({
  name: product?.name || '',
  description: product?.description || '',
  price: product?.price ?? '',
  category: product?.category || 'men',
  type: product?.type || '',
});

let lastOptionId = 0;
const createOption = (name = '', extra = {}) => ({ id: `option-${++lastOptionId}`, name, ...extra });
const stockKey = (color, size) => `${color.id}|${size.id}`;
const isNamed = (option) => option.name.trim() !== '';
const hasDuplicateNames = (options) => new Set(options.map((option) => option.name.trim())).size !== options.length;

// Stock is stored against option ids, not names, so renaming a color or size never loses it.
const toVariants = (product) => {
  const colors = (product?.colors || []).map((color) => createOption(color.name || '', { hex: color.hex || '' }));
  const sizes = (product?.sizes || []).map((size) => createOption(String(size)));
  const findOrAdd = (options, name, extra) => {
    let option = options.find((item) => item.name.trim() === name.trim());
    if (!option) {
      option = createOption(name, extra);
      options.push(option);
    }
    return option;
  };
  const stock = {};
  (product?.inventory || []).forEach((item) => {
    const color = findOrAdd(colors, item.color, { hex: '' });
    const size = findOrAdd(sizes, item.size);
    stock[stockKey(color, size)] = item.stock;
  });
  return { colors, sizes, stock };
};

const inventorySignature = (inventory = []) => JSON.stringify(
  inventory.map((item) => [item.color.trim(), item.size.trim(), Number(item.stock)]).sort()
);

const ProductForm = ({ product, title, submitLabel, onSubmit }) => {
  const [formData, setFormData] = useState(() => toFormValues(product));
  const [images, setImages] = useState([]);
  const [variants, setVariants] = useState(() => toVariants(product));
  const [existingImages, setExistingImages] = useState(() => (product?.images || []).map((image) => ({ ...image, keep: true })));
  const previewUrls = useRef(new Set());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [imageError, setImageError] = useState('');
  const { colors, sizes, stock } = variants;
  const inventory = colors.filter(isNamed).flatMap((color) => sizes.filter(isNamed).map((size) => {
    const key = stockKey(color, size);
    return { key, color: color.name.trim(), size: size.name.trim(), stock: stock[key] ?? 0 };
  }));

  useEffect(() => () => {
    previewUrls.current.forEach((preview) => URL.revokeObjectURL(preview));
  }, []);

  const changeField = (event) => {
    setFormData((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const selectImages = (event) => {
    const selected = Array.from(event.target.files || []);
    event.target.value = '';
    const totalSize = [...images.map(({ file }) => file), ...selected].reduce((sum, file) => sum + file.size, 0);
    if (totalSize > MAX_UPLOAD_MB * 1024 * 1024) {
      setImageError(`New images can be ${MAX_UPLOAD_MB} MB in total each time you save. Choose smaller files, or save and then add the rest.`);
      return;
    }
    setImageError('');
    const selectedImages = selected.map((file) => {
      const preview = URL.createObjectURL(file);
      previewUrls.current.add(preview);
      return { file, preview };
    });
    setImages((current) => [
      ...current,
      ...selectedImages,
    ]);
  };

  const updateStock = (key, value) => {
    setVariants((current) => ({ ...current, stock: { ...current.stock, [key]: value } }));
  };

  // group is 'colors' or 'sizes'
  const addOption = (group, extra) => {
    setVariants((current) => ({ ...current, [group]: [...current[group], createOption('', extra)] }));
  };

  const updateOption = (group, id, changes) => {
    setVariants((current) => ({
      ...current,
      [group]: current[group].map((option) => option.id === id ? { ...option, ...changes } : option),
    }));
  };

  const removeOption = (group, id) => {
    setVariants((current) => ({ ...current, [group]: current[group].filter((option) => option.id !== id) }));
  };

  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');
    setImageError('');
    setSuccess('');

    try {
      const namedColors = colors.filter(isNamed);
      const namedSizes = sizes.filter(isNamed);
      const validColors = namedColors.map((color) => ({
        name: color.name.trim(),
        ...(color.hex.trim() ? { hex: color.hex.trim() } : {}),
      }));
      const validSizes = namedSizes.map((size) => size.name.trim());
      const validInventory = inventory.map((item) => ({
        color: item.color,
        size: item.size,
        stock: Number(item.stock),
      }));
      const retainedImages = existingImages.filter((image) => image.keep !== false);

      if (validColors.length === 0) {
        throw new Error('Add at least one color before saving this product.');
      }
      if (validSizes.length === 0) {
        throw new Error('Add at least one size so stock can be tracked. Use "One Size" if the product has no sizes.');
      }
      if (hasDuplicateNames(namedColors) || hasDuplicateNames(namedSizes)) {
        throw new Error('Each color and each size can only be listed once.');
      }
      if (retainedImages.length + images.length > 5) {
        throw new Error('A product can have no more than 5 images.');
      }
      if (retainedImages.length + images.length === 0) {
        throw new Error('Keep or add at least one product image.');
      }

      const payload = new FormData();
      payload.append('name', formData.name);
      payload.append('description', formData.description);
      payload.append('price', String(formData.price));
      payload.append('category', formData.category);
      payload.append('type', formData.type);
      payload.append('colors', JSON.stringify(validColors));
      payload.append('sizes', JSON.stringify(validSizes));
      // When editing, stock is sent only if it changed, along with the stock the edit started from.
      if (!product) {
        payload.append('inventory', JSON.stringify(validInventory));
      } else if (inventorySignature(validInventory) !== inventorySignature(product.inventory)) {
        payload.append('inventory', JSON.stringify(validInventory));
        payload.append('expectedInventory', JSON.stringify(product.inventory || []));
      }
      if (product) payload.append('existingImages', JSON.stringify(retainedImages));
      images.forEach(({ file }) => payload.append('images', file));

      const response = await onSubmit(payload);
      if (response?.updatedProduct?.images) {
        setExistingImages(response.updatedProduct.images.map((image) => ({ ...image, keep: true })));
        images.forEach((image) => {
          URL.revokeObjectURL(image.preview);
          previewUrls.current.delete(image.preview);
        });
        setImages([]);
        setVariants(toVariants(response.updatedProduct));
      }
      setSuccess(response?.message || 'Product saved successfully.');
    } catch (submitError) {
      setError(submitError?.response?.data?.message || (typeof submitError === 'string' ? submitError : submitError?.message) || 'Unable to save the product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className={styles.formCard}>
      <h1 className={styles.title}>{title}</h1>

      <form onSubmit={submit} className={styles.form}>
        <section className={styles.section}>
          <h2>Product information</h2>
          <div className={styles.formGroup}>
            <label htmlFor="product-name">Product name</label>
            <input id="product-name" type="text" name="name" value={formData.name} onChange={changeField} required maxLength={160} className={styles.input} placeholder="e.g. Classic Denim Jacket" />
          </div>
          <div className={styles.formGroup}>
            <label htmlFor="product-description">Description</label>
            <textarea id="product-description" name="description" value={formData.description} onChange={changeField} required maxLength={5000} className={styles.textarea} placeholder="Product details..." />
          </div>
          <div className={styles.row}>
            <div className={styles.formGroup}>
              <label htmlFor="product-category">Category</label>
              <select id="product-category" name="category" value={formData.category} onChange={changeField} className={styles.select}>
                <option value="men">Men</option>
                <option value="women">Women</option>
                <option value="kids">Kids</option>
              </select>
            </div>
            <div className={styles.formGroup}>
              <label htmlFor="product-type">Type</label>
              <input id="product-type" type="text" name="type" value={formData.type} onChange={changeField} required maxLength={100} className={styles.input} placeholder="e.g. Jacket, T-Shirt" />
            </div>
          </div>
          {product && (
            <p className={styles.note}>
              Customer rating: {Number(product.averageRating || 0).toFixed(1)} / 5
              {' · '}{Number(product.numReviews || 0)} reviews (managed by customer reviews)
            </p>
          )}
        </section>

        <section className={styles.section}>
          <h2>Pricing</h2>
          <div className={styles.formGroup}>
            <label htmlFor="product-price">Price (₹)</label>
            <input id="product-price" type="number" name="price" value={formData.price} onChange={changeField} required min="0" step="0.01" className={styles.input} />
          </div>
          <p className={styles.note}>Discounted price and brand are not fields in the current product model.</p>
        </section>

        <section className={styles.section}>
          <h2>Product images</h2>
          <p className={styles.note}>Keep images by leaving them selected. Removed images are detached from this product when you save.</p>
          {existingImages.length > 0 && (
            <div className={styles.imageGrid}>
              {existingImages.map((image, index) => (
                <label className={styles.imageCard} key={`${image.public_id || image.url}-${index}`}>
                  <img src={resizedImage(image.url, 300)} alt={`${formData.name || 'Product'} image ${index + 1}`} />
                  <span><input type="checkbox" checked={image.keep !== false} onChange={(event) => {
                    setExistingImages((current) => current.map((item, imageIndex) => imageIndex === index
                      ? { ...item, keep: event.target.checked }
                      : item));
                  }} /> Keep image</span>
                </label>
              ))}
            </div>
          )}
          <div className={styles.formGroup}>
            <label htmlFor="product-images">Add images (up to 5 per product, {MAX_UPLOAD_MB} MB in total each time you save)</label>
            <input id="product-images" type="file" multiple accept="image/*" onChange={selectImages} className={styles.fileInput} />
            {imageError && <p className={styles.errorMessage} role="alert">{imageError}</p>}
          </div>
          {images.length > 0 && (
            <div className={styles.imageGrid}>
              {images.map((image, index) => (
                <div className={styles.imageCard} key={`${image.file.name}-${index}`}>
                  <img src={image.preview} alt={`New product image ${index + 1}`} />
                  <button type="button" className={styles.removeColor} onClick={() => {
                    URL.revokeObjectURL(image.preview);
                    previewUrls.current.delete(image.preview);
                    setImages((current) => current.filter((_, imageIndex) => imageIndex !== index));
                  }}>Remove image</button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className={styles.section}>
          <h2>Variants and inventory</h2>
          <fieldset className={styles.colorEditor}>
            <legend>Colors</legend>
            <p>Colors belong to this product. Hex values are optional.</p>
            {colors.map((color, index) => (
              <div className={styles.colorRow} key={color.id}>
                <input type="text" value={color.name} onChange={(event) => updateOption('colors', color.id, { name: event.target.value })} className={styles.input} placeholder="Color name" aria-label={`Color ${index + 1} name`} />
                <input type="text" value={color.hex} onChange={(event) => updateOption('colors', color.id, { hex: event.target.value })} className={styles.input} placeholder="#RRGGBB (optional)" pattern="^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$" aria-label={`Color ${index + 1} hex value`} />
                <button type="button" className={styles.removeColor} onClick={() => removeOption('colors', color.id)}>Remove</button>
              </div>
            ))}
            <button type="button" className={styles.addColor} onClick={() => addOption('colors', { hex: '' })}>+ Add color</button>
          </fieldset>

          <fieldset className={styles.colorEditor}>
            <legend>Sizes</legend>
            <p>Add at least one size. Use "One Size" if the product has no sizes.</p>
            {sizes.map((size, index) => (
              <div className={styles.colorRow} key={size.id}>
                <input type="text" value={size.name} onChange={(event) => updateOption('sizes', size.id, { name: event.target.value })} className={styles.input} placeholder="S, M, L, 28, 30..." aria-label={`Size ${index + 1}`} />
                <button type="button" className={styles.removeColor} onClick={() => removeOption('sizes', size.id)}>Remove</button>
              </div>
            ))}
            <button type="button" className={styles.addColor} onClick={() => addOption('sizes')}>+ Add size</button>
          </fieldset>

          {inventory.length > 0 && (
            <fieldset className={styles.colorEditor}>
              <legend>Stock by variant</legend>
              <p>Renaming a color or size keeps its stock.</p>
              <div className={styles.inventoryTable}>
                <strong className={styles.inventoryHeader}>Color</strong>
                <strong className={styles.inventoryHeader}>Size</strong>
                <strong className={styles.inventoryHeader}>Quantity</strong>
                {inventory.map((item) => (
                  <React.Fragment key={item.key}>
                    <span className={styles.inventoryCell}>{item.color}</span>
                    <span className={styles.inventoryCell}>{item.size}</span>
                    <input type="number" min="0" step="1" required value={item.stock} onChange={(event) => updateStock(item.key, event.target.value)} className={styles.inventoryInput} aria-label={`${item.color} ${item.size} stock`} />
                  </React.Fragment>
                ))}
              </div>
            </fieldset>
          )}
        </section>

        <p className={styles.note}>The current product model has no active/inactive field; products can only be removed using the existing delete behavior.</p>
        {error && <p className={styles.errorMessage} role="alert">{error}</p>}
        {success && <p className={styles.successMessage} role="status">{success}</p>}
        <div className={styles.formActions}>
          <button type="submit" className={styles.submitButton} disabled={saving}>{saving ? 'Saving…' : submitLabel}</button>
        </div>
      </form>
    </section>
  );
};

export default ProductForm;
