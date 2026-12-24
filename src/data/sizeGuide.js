// General body measurements in inches. Replace them with the measurements of your own clothes.
// The page works out the centimetres from these.
export const SIZE_GUIDE = {
  men: {
    title: "Men's sizes",
    columns: ['Size', 'Chest', 'Waist'],
    rows: [
      ['XS', '34–36', '28–30'],
      ['S', '36–38', '30–32'],
      ['M', '38–40', '32–34'],
      ['L', '40–42', '34–36'],
      ['XL', '42–44', '36–38'],
      ['XXL', '44–46', '38–40'],
    ],
  },
  women: {
    title: "Women's sizes",
    columns: ['Size', 'Bust', 'Waist', 'Hip'],
    rows: [
      ['XS', '32', '26', '36'],
      ['S', '34', '28', '38'],
      ['M', '36', '30', '40'],
      ['L', '38', '32', '42'],
      ['XL', '40', '34', '44'],
      ['XXL', '42', '36', '46'],
    ],
  },
  kids: {
    title: "Kids' sizes",
    columns: ['Age', 'Height', 'Chest'],
    rows: [
      ['2–3 years', '38', '21.5'],
      ['4–5 years', '43', '23'],
      ['6–7 years', '48', '25'],
      ['8–9 years', '53', '27'],
      ['10–11 years', '58', '29.5'],
      ['12–13 years', '62', '32'],
    ],
  },
};
