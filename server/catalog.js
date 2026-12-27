export const cafes = [
  { id: 'craving-corner', name: 'Craving Corner', cuisine: 'Fast food & fusion', description: 'Big cravings, quick bites, happy breaks.', image: '/images/craving-corner.png', icon: '🍔', color: '#ef7655' },
  { id: 'food-adda', name: 'Food Adda', cuisine: 'North Indian', description: 'Comforting classics, served fresh.', image: '/images/food-adda.png', icon: '🍛', color: '#e5a331' },
  { id: 'snack-pot-cafe', name: 'Snack Pot Cafe', cuisine: 'Snacks & drinks', description: 'Your little pick-me-up between classes.', image: '/images/snack-pot-cafe.png', icon: '🥤', color: '#d27d45' },
  { id: 'hunger-hub', name: 'Hunger Hub', cuisine: 'South Indian', description: 'A little taste of home, every day.', image: '/images/hunger-hub.png', icon: '🥥', color: '#658a62' }
];

const menuDefinitions = {
  'craving-corner': {
    veg: [['Classic veg burger', '🍔', 119], ['Paneer tikka wrap', '🌯', 139], ['Masala fries', '🍟', 89], ['Cheese corn pizza', '🍕', 179], ['Veg hakka noodles', '🍜', 149], ['Crispy veg momos', '🥟', 109], ['Loaded paneer quesadilla', '🌯', 169, '/Craving%20Corner/8%20Paneer%20tikka%20wrap.jpeg'], ['Crispy corn burger', '🍔', 149, '/Craving%20Corner/7%20Classic%20veg%20burger.jpeg']],
    nonVeg: [['Smoky chicken burger', '🍔', 159], ['Chicken tikka wrap', '🌯', 169], ['Peri peri chicken bites', '🍗', 179], ['Pepper chicken pizza', '🍕', 219], ['Chicken hakka noodles', '🍜', 189], ['Chicken momos', '🥟', 149], ['Grilled chicken sandwich', '🥪', 179, '/Craving%20Corner/1%20Smoky%20chicken%20burger.jpeg'], ['Chicken popcorn bites', '🍗', 159, '/Craving%20Corner/3%20Peri%20peri%20chicken%20bites.jpeg']],
    vegan: [['Chickpea crunch burger', '🍔', 139], ['Tofu chilli wrap', '🌯', 149], ['Sweet potato fries', '🍟', 99], ['Garden harvest pizza', '🍕', 189], ['Vegan garlic noodles', '🍜', 159], ['Steamed veggie momos', '🥟', 119], ['Vegan hummus wrap', '🌯', 159, '/Craving%20Corner/14%20Tofu%20chilli%20wrap.jpeg'], ['Chickpea power bowl', '🥙', 169, '/Craving%20Corner/13%20Chickpea%20crunch%20burger.jpeg']]
  },
  'food-adda': {
    veg: [['Paneer butter masala', '🍛', 189], ['Dal makhani & rice', '🥘', 159], ['Chole bhature', '🫓', 149], ['Aloo paratha plate', '🫓', 129], ['Shahi paneer bowl', '🍲', 199], ['Veg pulao & raita', '🍚', 149], ['Kadai paneer bowl', '🍛', 199, '/Food%20Adda/7%20Paneer%20butter%20masala.jpeg'], ['Jeera rajma rice', '🍚', 169, '/Food%20Adda/12%20Veg%20pulao%20%26%20raita.jpeg']],
    nonVeg: [['Butter chicken bowl', '🍛', 229], ['Chicken biryani', '🍚', 219], ['Chicken tikka plate', '🍗', 239], ['Egg curry & rice', '🥚', 169], ['Keema paratha', '🫓', 189], ['Chicken korma', '🍲', 239], ['Tandoori chicken wrap', '🌯', 199, '/Food%20Adda/3%20Chicken%20tikka%20plate.jpeg'], ['Chicken curry & rice', '🍛', 219, '/Food%20Adda/1%20Butter%20chicken%20bowl.jpeg']],
    vegan: [['Chana masala & rice', '🍲', 149], ['Baingan bharta plate', '🍆', 159], ['Vegan dal tadka', '🥘', 139], ['Aloo gobi bowl', '🥔', 149], ['Jeera rice & kala chana', '🍚', 159], ['Tandoori soya chaap', '🥙', 189], ['Vegan chana wrap', '🌯', 159, '/Food%20Adda/13%20Chana%20masala%20%26%20rice.jpeg'], ['Smoky baingan with roti', '🍆', 169, '/Food%20Adda/14%20Baingan%20bharta%20plate.jpeg']]
  },
  'snack-pot-cafe': {
    veg: [['Masala chai & samosa', '☕', 79], ['Crispy cheese sandwich', '🥪', 119], ['Peri peri nachos', '🧀', 129], ['Chocolate brownie', '🍫', 99], ['Mango lassi', '🥭', 89], ['Veg puff & cold coffee', '🥐', 119], ['Grilled veggie panini', '🥪', 139, '/Snack%20Pot%20Cafe/8%20Crispy%20cheese%20sandwich.jpeg'], ['Corn and cheese toast', '🌽', 129, '/Snack%20Pot%20Cafe/9%20Peri%20peri%20nachos.jpeg']],
    nonVeg: [['Chicken mayo sandwich', '🥪', 159], ['Egg puff duo', '🥚', 89], ['Chicken cheese toastie', '🍞', 169], ['Tuna mayo melt', '🥪', 189], ['Chicken popcorn cup', '🍗', 149], ['Omelette masala roll', '🌯', 129], ['Chicken tikka sandwich', '🥪', 179, '/Snack%20Pot%20Cafe/1%20Chicken%20mayo%20sandwich.jpeg'], ['Spicy egg roll', '🌯', 139, '/Snack%20Pot%20Cafe/6%20Omelette%20masala%20roll.jpeg']],
    vegan: [['Oat milk iced coffee', '🧋', 119], ['Peanut butter toast', '🍞', 99], ['Vegan banana bread', '🍌', 109], ['Hummus veggie sticks', '🥕', 119], ['Lemon mint cooler', '🍋', 79], ['Chilli corn cup', '🌽', 89], ['Vegan hummus snack plate', '🥕', 139, '/Snack%20Pot%20Cafe/16%20Hummus%20veggie%20sticks.jpeg'], ['Roasted chickpea cup', '🫘', 109, '/Snack%20Pot%20Cafe/18%20Chilli%20corn%20cup.jpeg']]
  },
  'hunger-hub': {
    veg: [['Masala dosa', '🥞', 119], ['Idli sambar (3 pcs)', '🍘', 89], ['Medu vada plate', '🍩', 99], ['Paneer dosa', '🥞', 159], ['Lemon rice bowl', '🍚', 109], ['Mini uttapam trio', '🫓', 129], ['Crispy podi idli', '🍘', 99, '/Hunger%20Hub/8%20Idli%20sambar%20(3%20pcs).jpeg'], ['Vegetable sambar rice', '🍚', 139, '/Hunger%20Hub/11%20Lemon%20rice%20bowl.jpeg']],
    nonVeg: [['Egg dosa', '🥞', 139], ['Chicken chettinad bowl', '🍗', 219], ['Egg appam curry', '🥚', 169], ['Pepper chicken rice', '🍚', 199], ['Chicken 65 bites', '🍗', 179], ['Andhra chicken meal', '🍛', 229], ['Chicken dosa roll', '🌯', 179, '/Hunger%20Hub/2%20Chicken%20chettinad%20bowl.jpeg'], ['Pepper chicken masala', '🍗', 209, '/Hunger%20Hub/4%20Pepper%20chicken%20rice.jpeg']],
    vegan: [['Vegan ragi dosa', '🥞', 109], ['Pesarattu moong dosa', '🫓', 129], ['Coconut rice bowl', '🥥', 119], ['Vegan lemon sevai', '🍜', 109], ['Sundal snack cup', '🫘', 79], ['Tomato rice & podi', '🍚', 119], ['Vegan coconut dosa', '🥞', 129, '/Hunger%20Hub/13%20Vegan%20ragi%20dosa.jpeg'], ['Vegetable coconut rice', '🥥', 139, '/Hunger%20Hub/15%20Coconut%20rice%20bowl.jpeg']]
  }
};

export const menuItems = cafes.flatMap((cafe) => {
  const groups = menuDefinitions[cafe.id];
  return [
    ...groups.veg.map(([name, emoji, price, image], index) => ({ id: `${cafe.id}-veg-${index + 1}`, cafeId: cafe.id, name, emoji, price, dietary: 'veg', ...(image ? { image } : {}) })),
    ...groups.nonVeg.map(([name, emoji, price, image], index) => ({ id: `${cafe.id}-nonveg-${index + 1}`, cafeId: cafe.id, name, emoji, price, dietary: 'non-veg', ...(image ? { image } : {}) })),
    ...groups.vegan.map(([name, emoji, price, image], index) => ({ id: `${cafe.id}-vegan-${index + 1}`, cafeId: cafe.id, name, emoji, price, dietary: 'vegan', ...(image ? { image } : {}) }))
  ];
});

export const inventoryItems = cafes.flatMap((cafe) => [
  { inventoryId: `${cafe.id}-rice`, cafeId: cafe.id, name: 'Rice', quantity: 18, unit: 'kg', lowStockAt: 5 },
  { inventoryId: `${cafe.id}-vegetables`, cafeId: cafe.id, name: 'Fresh vegetables', quantity: 12, unit: 'kg', lowStockAt: 4 },
  { inventoryId: `${cafe.id}-cooking-oil`, cafeId: cafe.id, name: 'Cooking oil', quantity: 9, unit: 'L', lowStockAt: 3 },
  { inventoryId: `${cafe.id}-spices`, cafeId: cafe.id, name: 'Spice mix', quantity: 6, unit: 'kg', lowStockAt: 2 }
]);
