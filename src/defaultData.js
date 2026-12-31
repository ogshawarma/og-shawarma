export const DEFAULT_POS_DATA = {
  settings: {
    restaurantName: "2BRO'S OG SHAWARMA",
    shortName: 'OG SHAWARMA',
    tagline: 'ROLL • BITE • REPEAT',
    footerNote: 'GOOD FOOD. BOLD TASTE. NO COMPROMISE.',
    address: '',
    phone: '',
    gstin: '',
    instagram: '@ogshawarma.nagpur',
    taxRate: 0,
    taxLabel: 'GST',
    paperWidth: '80mm',
    billPrefix: 'OG-',
    nextBillNumber: 1001,
    nextKotNumber: 101,
    tokenStartNumber: 160,
    nextTokenNumber: 160,
    lastTokenBusinessDate: ''
  },
  categories: [
    { id: 'shawarma', code: '01', name: 'SIGNATURE SHAWARMA' },
    { id: 'sandwiches', code: '02', name: 'SIGNATURE SANDWICHES' },
    { id: 'fries', code: '03', name: 'FRIES' },
    { id: 'biryani', code: '04', name: 'OG BIRYANI' }
  ],
  menu: [
    { id: 'sh-1', shortcutKey: 'A', categoryId: 'shawarma', name: 'OG CHICKEN SHAWARMA', price: 79, available: true, isVeg: false },
    { id: 'sh-2', shortcutKey: 'B', categoryId: 'shawarma', name: 'CHEESE CHICKEN SHAWARMA', price: 99, available: true, isVeg: false },
    { id: 'sh-3', shortcutKey: 'C', categoryId: 'shawarma', name: 'OG SPICY CHICKEN SHAWARMA', price: 89, available: true, isVeg: false },
    { id: 'sh-4', shortcutKey: 'D', categoryId: 'shawarma', name: 'TANDOORI CHICKEN SHAWARMA', price: 89, available: true, isVeg: false },
    { id: 'sh-5', shortcutKey: 'E', categoryId: 'shawarma', name: 'GARLIC CHICKEN SHAWARMA', price: 89, available: true, isVeg: false },
    { id: 'sh-6', shortcutKey: 'F', categoryId: 'shawarma', name: 'MINTY CHICKEN SHAWARMA', price: 89, available: true, isVeg: false },

    { id: 'sw-1', shortcutKey: 'G', categoryId: 'sandwiches', name: 'CHICKEN TIKKA SANDWICH', price: 79, available: true, isVeg: false },
    { id: 'sw-2', shortcutKey: 'H', categoryId: 'sandwiches', name: 'OG CHICKEN SANDWICH', price: 79, available: true, isVeg: false },
    { id: 'sw-3', shortcutKey: 'I', categoryId: 'sandwiches', name: 'CHICKEN CHEESE SANDWICH', price: 89, available: true, isVeg: false },
    { id: 'sw-4', shortcutKey: 'J', categoryId: 'sandwiches', name: 'CHICKEN PERI PERI SANDWICH', price: 89, available: true, isVeg: false },
    { id: 'sw-5', shortcutKey: 'K', categoryId: 'sandwiches', name: 'MINTY CHICKEN SANDWICH', price: 89, available: true, isVeg: false },
    { id: 'sw-6', shortcutKey: 'L', categoryId: 'sandwiches', name: 'OG VEG CHEESE SANDWICH', price: 79, available: true, isVeg: true },
    { id: 'sw-7', shortcutKey: 'M', categoryId: 'sandwiches', name: 'OG TANDOORI TOFU SANDWICH', price: 89, available: true, isVeg: true },
    { id: 'sw-8', shortcutKey: 'N', categoryId: 'sandwiches', name: 'TOFU PANEER CHEESE SANDWICH', price: 89, available: true, isVeg: true },

    { id: 'fr-1', shortcutKey: 'O', categoryId: 'fries', name: 'PERI PERI FRIES', price: 69, available: true, isVeg: true },
    { id: 'fr-2', shortcutKey: 'P', categoryId: 'fries', name: 'SALTED FRIES', price: 69, available: true, isVeg: true },
    { id: 'fr-3', shortcutKey: 'Q', categoryId: 'fries', name: 'CHICKEN FRIES', price: 89, available: true, isVeg: false },

    {
      id: 'br-1',
      shortcutKey: 'R',
      categoryId: 'biryani',
      name: 'OG CHICKEN DUM BIRYANI',
      variants: [
        { label: 'HALF', price: 79 },
        { label: 'FULL', price: 149 }
      ],
      available: true,
      isVeg: false
    },
    {
      id: 'br-2',
      shortcutKey: 'S',
      categoryId: 'biryani',
      name: 'OG CHICKEN TIKKA BONELESS BIRYANI',
      variants: [
        { label: 'HALF', price: 99 },
        { label: 'FULL', price: 169 }
      ],
      available: true,
      isVeg: false
    },
    {
      id: 'br-3',
      shortcutKey: 'T',
      categoryId: 'biryani',
      name: 'OG EGG BIRYANI',
      variants: [
        { label: 'HALF', price: 75 },
        { label: 'FULL', price: 139 }
      ],
      available: true,
      isVeg: false
    }
  ],
  orders: [],
  heldOrders: []
};
