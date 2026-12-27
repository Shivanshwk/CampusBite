import { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { api } from './api.js';

const cafes = [
  { id: 'craving-corner', name: 'Craving Corner', cuisine: 'Fast food & fusion', description: 'Big cravings, quick bites, happy breaks.', image: '/images/craving-corner.png', icon: '🍔', color: '#ef7655' },
  { id: 'food-adda', name: 'Food Adda', cuisine: 'South Indian', description: 'A little taste of home, every day.', image: '/images/food-adda.png', icon: '🍛', color: '#e5a331' },
  { id: 'snack-pot-cafe', name: 'Snack Pot Cafe', cuisine: 'Snacks & drinks', description: 'Your little pick-me-up between classes.', image: '/images/snack-pot-cafe.png', icon: '🥤', color: '#d27d45' },
  { id: 'hunger-hub', name: 'Hunger Hub', cuisine: 'North Indian', description: 'Comforting classics, served fresh.', image: '/images/hunger-hub.png', icon: '🥥', color: '#658a62' }
];
const menuCategories = [
  { dietary: 'veg', label: 'VEG' },
  { dietary: 'non-veg', label: 'NON-VEG' },
  { dietary: 'vegan', label: 'VEGAN' }
];
const cafeImageFolders = {
  'craving-corner': 'Craving Corner',
  'food-adda': 'Food Adda',
  'snack-pot-cafe': 'Snack Pot Cafe',
  'hunger-hub': 'Hunger Hub'
};
const statusNames = { awaiting_payment: 'Awaiting payment verification', received: 'Order received', preparing: 'Being prepared', ready: 'Ready for pickup', completed: 'Picked up', cancelled: 'Cancelled' };
const paymentStatusNames = { pending: 'Payment pending verification', cash_due: 'Cash due at pickup', paid: 'Paid' };

function menuImage(item) {
  if (item.image) return item.image;
  const itemId = item.itemId || item.id || '';
  const match = itemId.match(/-(veg|nonveg|vegan)-(\d+)$/);
  const folder = cafeImageFolders[item.cafeId];
  if (!match || !folder) return `/images/${item.cafeId}.png`;

  const groupOffset = { nonveg: 0, veg: 6, vegan: 12 }[match[1]];
  const imageNumber = groupOffset + Number(match[2]);
  let fileName = item.name;
  if (item.cafeId === 'food-adda' && match[1] === 'veg' && match[2] === '5') fileName = 'v';
  if (item.cafeId === 'hunger-hub' && match[1] === 'veg' && match[2] === '1') fileName = ' Masala dosa';

  return `/${encodeURIComponent(folder)}/${imageNumber}%20${encodeURIComponent(fileName)}.jpeg`;
}

function money(value) {
  const amount = Number(value);
  return `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 2 })}`;
}

function App() {
  const menuCarouselRefs = useRef({});
  const [route, setRoute] = useState('home');
  const [menu, setMenu] = useState([]);
  const [backendStatus, setBackendStatus] = useState('checking');
  const [paymentConfig, setPaymentConfig] = useState({ upiIds: {} });
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('campusbite-user') || 'null'); } catch { return null; }
  });
  const [token, setToken] = useState(() => localStorage.getItem('campusbite-token') || '');
  const [pendingCafe, setPendingCafe] = useState('');
  const [selectedCafe, setSelectedCafe] = useState('');
  const [cart, setCart] = useState(() => {
    try { return JSON.parse(localStorage.getItem('campusbite-cart') || '[]'); } catch { return []; }
  });
  const [orders, setOrders] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [inventoryForm, setInventoryForm] = useState({ name: '', quantity: '', unit: 'kg', lowStockAt: '' });
  const [profileOpen, setProfileOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [onlineMethod, setOnlineMethod] = useState('qr');
  const [offerInput, setOfferInput] = useState('');
  const [appliedOffer, setAppliedOffer] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);
  const [lastOrder, setLastOrder] = useState(null);
  const [checkoutStep, setCheckoutStep] = useState('token');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ name: '', studentId: '', email: '', password: '', role: 'student', cafeId: '', inviteCode: '' });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '' });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    localStorage.setItem('campusbite-cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    api('/menu').then((items) => setMenu(items.map((item) => ({ ...item, itemId: item.itemId || item.id }))))
      .catch((cause) => setError(cause.message));
    api('/health').then((health) => setBackendStatus(health.database))
      .catch(() => setBackendStatus('offline'));
    api('/payment-config').then(setPaymentConfig)
      .catch(() => setPaymentConfig({ upiIds: {} }));
  }, []);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(''), 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const currentCafe = cafes.find((cafe) => cafe.id === selectedCafe);
  const userCafe = cafes.find((cafe) => cafe.id === user?.cafeId);
  const currentUpiId = paymentConfig.upiIds?.[cart[0]?.cafeId] || '';
  const orderUpiId = paymentConfig.upiIds?.[lastOrder?.cafeId] || '';
  const lastOrderItemCount = lastOrder?.items?.reduce((count, item) => count + item.quantity, 0) || 0;
  const cartTotal = cart.reduce((total, item) => total + item.price * item.quantity, 0);
  const discount = appliedOffer ? Math.round(cartTotal * 0.1 * 100) / 100 : 0;
  const payableTotal = cartTotal - discount;
  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  const menuByDiet = useMemo(() => ({
    veg: menu.filter((item) => item.cafeId === selectedCafe && item.dietary === 'veg'),
    'non-veg': menu.filter((item) => item.cafeId === selectedCafe && item.dietary === 'non-veg'),
    vegan: menu.filter((item) => item.cafeId === selectedCafe && item.dietary === 'vegan')
  }), [menu, selectedCafe]);
  const upiUri = useMemo(() => {
    if (!lastOrder || !orderUpiId || !['payment', 'token'].includes(checkoutStep)) return '';
    const params = new URLSearchParams({
      pa: orderUpiId,
      pn: cafes.find((cafe) => cafe.id === lastOrder.cafeId)?.name || 'CampusBite',
      am: Number(lastOrder.total).toFixed(2),
      cu: 'INR',
      tn: `CampusBite ${lastOrder.token}`
    });
    return `upi://pay?${params.toString()}`;
  }, [lastOrder, orderUpiId, checkoutStep]);

  useEffect(() => {
    if (checkoutStep !== 'payment' || !upiUri) {
      setQrDataUrl('');
      return undefined;
    }
    let active = true;
    QRCode.toDataURL(upiUri, { width: 240, margin: 2, errorCorrectionLevel: 'M' })
      .then((dataUrl) => { if (active) setQrDataUrl(dataUrl); })
      .catch((cause) => { if (active) showError(`Could not create the payment QR code: ${cause.message}`); });
    return () => { active = false; };
  }, [checkoutStep, upiUri]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);

  useEffect(() => {
    Object.values(menuCarouselRefs.current).forEach((carousel) => carousel?.scrollTo({ left: 0 }));
  }, [selectedCafe]);

  useEffect(() => {
    if (route === 'admin' && user?.role === 'admin' && token) {
      loadOrders();
      loadInventory();
    }
  }, [route, user?.role, token]);

  function navigateToSection(sectionId) {
    if (route !== 'home') {
      setRoute('home');
      window.setTimeout(() => document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' }), 100);
      return;
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  }

  function showError(message) {
    setError(message);
    setNotice('');
  }

  function clearError() {
    setError('');
  }

  function openCafe(cafeId) {
    clearError();
    setSelectedCafe(cafeId);
    setProfileOpen(false);
    if (!user || !token) {
      setPendingCafe(cafeId);
      setRoute('auth');
      setAuthMode('login');
      setNotice('Sign in to browse a menu and place an order.');
      return;
    }
    if (user.role === 'admin') {
      setNotice('Cafe owners can manage orders from their owner dashboard.');
      setRoute('admin');
      return;
    }
    setRoute('cafe');
  }

  function scrollMenu(dietary, direction) {
    const carousel = menuCarouselRefs.current[dietary];
    if (carousel) carousel.scrollBy({ left: carousel.clientWidth * direction * 0.8, behavior: 'smooth' });
  }

  function goToOrders() {
    clearError();
    setProfileOpen(false);
    if (user?.role === 'admin') {
      setRoute('admin');
    } else {
      setRoute('orders');
      loadOrders();
    }
  }

  async function loadOrders() {
    try {
      const result = await api('/orders', { token });
      setOrders(result);
    } catch (cause) {
      showError(cause.message);
    }
  }

  async function loadInventory() {
    try {
      setInventory(await api('/inventory', { token }));
    } catch (cause) {
      showError(cause.message);
    }
  }

  async function addInventoryItem(event) {
    event.preventDefault();
    clearError();
    try {
      await api('/inventory', {
        method: 'POST',
        token,
        body: JSON.stringify({
          ...inventoryForm,
          quantity: Number(inventoryForm.quantity),
          lowStockAt: Number(inventoryForm.lowStockAt)
        })
      });
      setInventoryForm({ name: '', quantity: '', unit: 'kg', lowStockAt: '' });
      await loadInventory();
      setNotice('Raw material added to your cafe inventory.');
    } catch (cause) {
      showError(cause.message);
    }
  }

  async function adjustInventory(item, change) {
    const quantity = Math.max(0, item.quantity + change);
    try {
      const updated = await api(`/inventory/${encodeURIComponent(item.inventoryId)}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ quantity })
      });
      setInventory((items) => items.map((entry) => entry.inventoryId === updated.inventoryId ? updated : entry));
    } catch (cause) {
      showError(cause.message);
    }
  }

  async function removeInventoryItem(item) {
    if (!window.confirm(`Remove ${item.name} from this cafe's inventory?`)) return;
    try {
      await api(`/inventory/${encodeURIComponent(item.inventoryId)}`, { method: 'DELETE', token });
      setInventory((items) => items.filter((entry) => entry.inventoryId !== item.inventoryId));
      setNotice(`${item.name} removed from inventory.`);
    } catch (cause) {
      showError(cause.message);
    }
  }

  function setAuthField(key, value) {
    setAuthForm((form) => ({ ...form, [key]: value }));
  }

  async function submitAuth(event) {
    event.preventDefault();
    setBusy(true);
    clearError();
    try {
      const path = authMode === 'login' ? '/auth/login' : '/auth/register';
      const payload = authMode === 'login'
        ? { identifier: authForm.studentId, password: authForm.password }
        : authForm;
      const result = await api(path, { method: 'POST', body: JSON.stringify(payload) });
      localStorage.setItem('campusbite-token', result.token);
      localStorage.setItem('campusbite-user', JSON.stringify(result.user));
      setToken(result.token);
      setUser(result.user);
      setAuthForm({ name: '', studentId: '', email: '', password: '', role: 'student', cafeId: '', inviteCode: '' });
      setNotice(`Welcome${result.user.name ? `, ${result.user.name.split(' ')[0]}` : ''}!`);
      if (result.user.role === 'admin') setRoute('admin');
      else if (pendingCafe) {
        setSelectedCafe(pendingCafe);
        setPendingCafe('');
        setRoute('cafe');
      } else setRoute('home');
    } catch (cause) {
      showError(cause.message);
    } finally {
      setBusy(false);
    }
  }

  function signOut() {
    localStorage.removeItem('campusbite-token');
    localStorage.removeItem('campusbite-user');
    setToken('');
    setUser(null);
    setProfileOpen(false);
    setRoute('home');
    setNotice('You have been signed out.');
  }

  function changeQuantity(item, delta) {
    setCart((items) => {
      const exists = items.find((entry) => entry.itemId === item.itemId);
      if (!exists && delta > 0) return [...items, { ...item, quantity: 1 }];
      return items.map((entry) => entry.itemId === item.itemId
        ? { ...entry, quantity: Math.max(0, Math.min(10, entry.quantity + delta)) }
        : entry).filter((entry) => entry.quantity > 0);
    });
  }

  function addToCart(item) {
    if (cart.some((entry) => entry.cafeId !== item.cafeId)) {
      showError('Orders are placed one cafe at a time. Clear your current basket before switching cafes.');
      return;
    }
    changeQuantity(item, 1);
    setNotice(`${item.name} added to your basket.`);
  }

  function applyOffer(event) {
    event.preventDefault();
    if (offerInput.trim().toUpperCase() !== 'SAVE10') {
      setAppliedOffer('');
      showError('That offer code is not valid. Try SAVE10.');
      return;
    }
    clearError();
    setAppliedOffer('SAVE10');
    setNotice('SAVE10 applied — you saved 10% on your food total.');
  }

  async function checkout() {
    const isOnlinePayment = paymentMethod === 'online';
    const selectedPaymentMethod = !isOnlinePayment ? 'Cash on delivery' : onlineMethod === 'qr' ? 'UPI QR' : 'UPI app';
    if (isOnlinePayment && !/^[\w.-]+@[\w.-]+$/.test(currentUpiId)) {
      showError('Online payment is not set up for this cafe yet. Ask the cafe owner to configure their merchant UPI ID.');
      return;
    }
    setPlacingOrder(true);
    clearError();
    try {
      const order = await api('/orders', {
        method: 'POST',
        token,
        body: JSON.stringify({
          cafeId: cart[0]?.cafeId,
          items: cart.map((item) => ({ itemId: item.itemId, quantity: item.quantity })),
          paymentMethod: selectedPaymentMethod,
          offerCode: appliedOffer || undefined
        })
      });
      setLastOrder(order);
      setCart([]);
      setCartOpen(false);
      setPaymentMethod('cash');
      setOnlineMethod('qr');
      setOfferInput('');
      setAppliedOffer('');
      setCheckoutStep(isOnlinePayment ? 'payment' : 'token');
    } catch (cause) {
      showError(cause.message);
    } finally {
      setPlacingOrder(false);
    }
  }

  async function updateOrderStatus(orderId, status) {
    try {
      await api(`/orders/${orderId}/status`, { method: 'PATCH', token, body: JSON.stringify({ status }) });
      await loadOrders();
      setNotice(`Order updated: ${statusNames[status]}.`);
    } catch (cause) {
      showError(cause.message);
    }
  }

  async function confirmOnlinePayment(orderId) {
    try {
      await api(`/orders/${orderId}/confirm-payment`, { method: 'POST', token });
      await loadOrders();
      setNotice('Payment verified. The order is now in the cafe preparation queue.');
    } catch (cause) {
      showError(cause.message);
    }
  }

  async function submitPassword(event) {
    event.preventDefault();
    setBusy(true);
    clearError();
    try {
      const result = await api('/auth/change-password', { method: 'POST', token, body: JSON.stringify(passwordForm) });
      setNotice(result.message);
      setPasswordForm({ currentPassword: '', newPassword: '' });
      setRoute('home');
    } catch (cause) {
      showError(cause.message);
    } finally {
      setBusy(false);
    }
  }

  const goHome = () => {
    setRoute('home');
    setProfileOpen(false);
    clearError();
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={goHome} aria-label="CampusBite home">
          <img src="/images/logo.jpg" alt="" />
          <span>campus<span className="brand-accent">bite</span><small>GOOD FOOD. RIGHT AROUND CAMPUS.</small></span>
        </button>
        <nav className="main-nav" aria-label="Main navigation">
          <button className={route === 'home' ? 'nav-active' : ''} onClick={goHome}>Home</button>
          <button onClick={() => navigateToSection('canteens')}>Canteens</button>
          <button onClick={() => navigateToSection('about')}>About</button>
        </nav>
        <div className="top-actions">
          {user ? (
            <div className="profile-wrap">
              <button className="profile-button" onClick={() => setProfileOpen(!profileOpen)} aria-expanded={profileOpen}>
                <span className="avatar">{user.name?.slice(0, 1).toUpperCase() || 'B'}</span>
                <span className="profile-name">{user.name?.split(' ')[0] || 'Account'}</span>
                <span className="chevron">⌄</span>
              </button>
              {profileOpen && <div className="profile-menu">
                <p className="profile-menu-label">{user.role === 'admin' ? 'CAFE OWNER' : 'STUDENT ACCOUNT'}</p>
                <button onClick={goToOrders}>{user.role === 'admin' ? 'Owner dashboard' : 'Your orders'}</button>
                {user.role === 'student' && <button onClick={goToOrders}>Order history</button>}
                <button onClick={() => { setRoute('password'); setProfileOpen(false); clearError(); }}>Change password</button>
                <button className="signout-link" onClick={signOut}>Sign out</button>
              </div>}
            </div>
          ) : <button className="button button-dark top-login" onClick={() => { setAuthMode('login'); setRoute('auth'); clearError(); }}>Log in <span>↗</span></button>}
          <button className="cart-button" onClick={() => user ? setCartOpen(true) : (setRoute('auth'), setAuthMode('login'))} aria-label={`Open basket, ${cartCount} items`}>
            <span className="cart-icon">▱</span><span className="cart-label">Basket</span>{cartCount > 0 && <b>{cartCount}</b>}
          </button>
        </div>
      </header>

      {backendStatus !== 'connected' && <div className={`service-banner ${backendStatus === 'offline' ? 'service-error' : ''}`}>
        <span className="status-dot" /> {backendStatus === 'checking' ? 'Connecting to CampusBite…' : backendStatus === 'offline' ? 'Menu browsing is available. Start the CampusBite API to enable sign-in and checkout.' : 'CampusBite API is running, but MongoDB Atlas is not connected. Add your Atlas URI to .env and restart the API.'}
      </div>}

      {error && <div className="toast toast-error" role="alert"><span>!</span>{error}<button onClick={clearError} aria-label="Dismiss error">×</button></div>}
      {notice && <div className="toast toast-success" role="status"><span>✓</span>{notice}<button onClick={() => setNotice('')} aria-label="Dismiss message">×</button></div>}

      {route === 'home' && <main className="home-page">
        <section className="hero">
          <div className="hero-shade" />
          <div className="hero-copy">
            <div className="eyebrow hero-eyebrow"><span /> YOUR CAMPUS, SERVED FRESH</div>
            <h1>Good food.<br /><em>Great campus</em> days.</h1>
            <p>From the first lecture to the last study session,<br className="desktop-break" /> find your favourite campus bites in one place.</p>
            <button className="button button-primary hero-button" onClick={() => document.getElementById('canteens')?.scrollIntoView({ behavior: 'smooth' })}>Explore the canteens <span>↓</span></button>
            <div className="hero-note"><span>✦</span> Made for the lunch-hour rush</div>
          </div>
          <div className="hero-sticker"><span className="sticker-star">✳</span><span>Made for<br /><b>campus life</b></span></div>
          <div className="hero-bottom"><span>01 — 04</span><span className="hero-line" /><span>FIND YOUR NEXT FAVOURITE</span></div>
        </section>

        <section className="intro-section content-width">
          <div><span className="eyebrow">THE CAMPUS FOOD SCENE</span><h2>One campus.<br /><em>Four ways</em> to delicious.</h2></div>
          <p>Four independent cafes, dozens of cravings and all your favourites just a few clicks away. See what's cooking today.</p>
        </section>

        <section className="canteens-section content-width" id="canteens">
          <div className="section-heading"><div><span className="eyebrow">PICK YOUR PLACE</span><h2>Meet the <em>canteens</em></h2></div><span className="section-count">04 SPOTS · ALL CAMPUS</span></div>
          <div className="cafe-grid">{cafes.map((cafe, index) => <button className="cafe-card" key={cafe.id} onClick={() => openCafe(cafe.id)}>
            <div className="cafe-image-wrap"><img src={cafe.image} alt={`${cafe.name} menu`} /><span className="cafe-number">0{index + 1}</span><span className="cafe-arrow">↗</span></div>
            <div className="cafe-card-copy"><div><h3>{cafe.name}</h3><span>{cafe.cuisine}</span></div><span className="cafe-icon" style={{ backgroundColor: `${cafe.color}20` }}>{cafe.icon}</span></div>
            <p>{cafe.description}</p>
          </button>)}</div>
        </section>

        <section className="food-strip">
          <div className="content-width strip-inner"><div><span className="eyebrow">A LITTLE SOMETHING FOR EVERYONE</span><h2>What's your <em>craving?</em></h2></div><div className="category-list">
            {[['🍕', 'Quick bites', 'craving-corner'], ['🍛', 'Comfort food', 'food-adda'], ['🧋', 'Snacks & sips', 'snack-pot-cafe'], ['🥞', 'South Indian', 'hunger-hub']].map(([icon, label, id]) => <button key={id} onClick={() => openCafe(id)}><span>{icon}</span>{label}<b>↗</b></button>)}
          </div></div>
        </section>

        <section className="about-section content-width" id="about">
          <div className="about-image"><img src="/images/campus-canteens.png" alt="Campus canteens" /><span className="about-seal">CAMPUS<br />MADE<br /><b>✳ 2026</b></span></div>
          <div className="about-copy"><span className="eyebrow">MORE THAN A MEAL</span><h2>Made for the<br /><em>in-between</em> moments.</h2><p>CampusBite brings your college's independent cafes together, so lunch breaks feel less like a queue and more like a little moment to look forward to.</p><div className="about-points"><span>✳ Four campus cafes</span><span>✳ Freshly made, always</span><span>✳ Easy pickup, no fuss</span></div><a className="text-link" href="mailto:hello@campusbite.example?subject=Hello%20CampusBite">Say hello <span>↗</span></a></div>
        </section>

        <section className="closing-band"><div className="content-width closing-inner"><span>YOUR NEXT BREAK IS GOING TO TASTE GOOD.</span><a href="#canteens" onClick={(event) => { event.preventDefault(); document.getElementById('canteens')?.scrollIntoView({ behavior: 'smooth' }); }}>Find your canteen <b>↗</b></a></div></section>
      </main>}

      {route === 'auth' && <main className="auth-page">
        <div className="auth-photo" />
        <section className="auth-panel">
          <button className="back-link" onClick={goHome}>← Back to campus</button>
          <span className="eyebrow">WELCOME TO CAMPUSBITE</span>
          <h1>{authMode === 'login' ? <>Good to<br /><em>see you.</em></> : <>Let's get<br /><em>you started.</em></>}</h1>
          <p className="auth-subtitle">{authMode === 'login' ? 'Your next favourite bite is just around the corner.' : 'Join your campus food community in a couple of steps.'}</p>
          <div className="auth-tabs"><button className={authMode === 'login' ? 'tab-active' : ''} onClick={() => { setAuthMode('login'); clearError(); }}>Log in</button><button className={authMode === 'register' ? 'tab-active' : ''} onClick={() => { setAuthMode('register'); clearError(); }}>Create account</button></div>
          <form onSubmit={submitAuth} className="auth-form">
            {authMode === 'register' && <>
              <label>YOUR NAME<input value={authForm.name} onChange={(e) => setAuthField('name', e.target.value)} placeholder="e.g. Aisha Sharma" autoComplete="name" required /></label>
              <label>ACCOUNT TYPE<select value={authForm.role} onChange={(e) => setAuthField('role', e.target.value)}><option value="student">Student</option><option value="admin">Cafe owner / admin</option></select></label>
              {authForm.role === 'admin' && <>
                <label>YOUR CAFE<select value={authForm.cafeId} onChange={(e) => setAuthField('cafeId', e.target.value)} required><option value="">Choose your cafe</option>{cafes.map((cafe) => <option value={cafe.id} key={cafe.id}>{cafe.name}</option>)}</select></label>
                <label>OWNER INVITE CODE<input type="password" value={authForm.inviteCode} onChange={(e) => setAuthField('inviteCode', e.target.value)} autoComplete="off" required /></label>
              </>}
              <label>EMAIL ADDRESS<input type="email" value={authForm.email} onChange={(e) => setAuthField('email', e.target.value)} placeholder="you@college.edu" autoComplete="email" required /></label>
            </>}
            <label>{authMode === 'login' ? 'CAMPUS ID OR EMAIL' : authForm.role === 'admin' ? 'OWNER ID' : 'STUDENT ID'}<input value={authForm.studentId} onChange={(e) => setAuthField('studentId', e.target.value)} placeholder={authMode === 'login' ? 'Your ID or email address' : 'e.g. 24BCS1042'} autoComplete="username" required /></label>
            <label>PASSWORD<input type="password" minLength={8} value={authForm.password} onChange={(e) => setAuthField('password', e.target.value)} placeholder={authMode === 'register' ? 'At least 8 characters' : 'Your password'} autoComplete={authMode === 'login' ? 'current-password' : 'new-password'} required /></label>
            {authMode === 'login' && <a className="forgot-link" href="mailto:hello@campusbite.example?subject=Password%20help">Need help signing in?</a>}
            <button className="button button-dark auth-submit" disabled={busy}>{busy ? 'One moment…' : authMode === 'login' ? 'Log in to CampusBite' : 'Create my account'} <span>↗</span></button>
          </form>
          <p className="auth-legal">By continuing, you agree to keep your campus account details safe.</p>
        </section>
      </main>}

      {route === 'cafe' && currentCafe && <main className="menu-page content-width">
        <button className="back-link menu-back" onClick={goHome}>← All canteens</button>
        <section className="menu-hero"><img src={currentCafe.image} alt="" /><div className="menu-hero-overlay" /><div className="menu-hero-copy"><span className="eyebrow">ON CAMPUS · MADE FRESH</span><h1>{currentCafe.name}</h1><p>{currentCafe.cuisine} · {currentCafe.description}</p></div><span className="menu-hero-icon">{currentCafe.icon}</span></section>
        <div className="menu-heading"><div><span className="eyebrow">THE GOOD STUFF</span><h2>What's on the <em>menu?</em></h2></div><span className="menu-availability"><i /> OPEN FOR LUNCH</span></div>
        <div className="menu-categories">
          {menuCategories.map(({ dietary, label }) => {
            const categoryItems = menuByDiet[dietary];
            return <section className="menu-category" key={dietary}>
              <div className="menu-category-heading">
                <h3><i className={`diet-dot ${dietary}`} />{label}</h3>
                <div className="menu-carousel-controls" aria-label={`Scroll ${label.toLowerCase()} menu`}>
                  <button type="button" aria-label={`Scroll ${label.toLowerCase()} menu left`} onClick={() => scrollMenu(dietary, -1)}>‹</button>
                  <button type="button" aria-label={`Scroll ${label.toLowerCase()} menu right`} onClick={() => scrollMenu(dietary, 1)}>›</button>
                </div>
              </div>
              {categoryItems.length ? <div className="menu-carousel" ref={(element) => { menuCarouselRefs.current[dietary] = element; }}>
                <div className="menu-grid">{categoryItems.map((item) => {
                  const quantity = cart.find((entry) => entry.itemId === item.itemId)?.quantity || 0;
                  return <article className="menu-card" key={item.itemId}>
                    <div className="food-art"><img src={menuImage(item)} alt={item.name} loading="lazy" /><i className={`diet-dot ${item.dietary}`} /></div>
                    <div className="menu-card-copy"><div className="menu-meta"><span>{item.dietary === 'non-veg' ? 'NON-VEG' : item.dietary.toUpperCase()}</span><span>·</span><span>FRESH TODAY</span></div><h3>{item.name}</h3><div className="menu-card-bottom"><b>{money(item.price)}</b>{quantity ? <div className="quantity-control"><button onClick={() => changeQuantity(item, -1)} aria-label={`Remove one ${item.name}`}>−</button><span>{quantity}</span><button onClick={() => changeQuantity(item, 1)} aria-label={`Add one ${item.name}`}>+</button></div> : <button className="add-button" onClick={() => addToCart(item)}>Add <span>+</span></button>}</div></div>
                  </article>;
                })}</div>
              </div> : <div className="empty-state">No {label.toLowerCase()} items available right now.</div>}
            </section>;
          })}
        </div>
      </main>}

      {route === 'orders' && <main className="content-width orders-page">
        <button className="back-link" onClick={goHome}>← Back home</button>
        <div className="page-title"><span className="eyebrow">YOUR CAMPUSBITE ACCOUNT</span><h1>Your <em>orders.</em></h1><p>Every bite you've ordered, all in one place.</p></div>
        {orders.length ? <div className="orders-list">{orders.map((order) => {
          const cafe = cafes.find((entry) => entry.id === order.cafeId);
          return <article className="order-card" key={order._id}><div className="order-card-top"><div><span className="eyebrow">PICKUP TOKEN</span><h3>{order.token}</h3></div><span className={`order-status status-${order.status}`}>{statusNames[order.status] || order.status}</span></div><p className="order-cafe">{cafe?.icon} {cafe?.name} <span>·</span> {new Date(order.createdAt).toLocaleString()}</p><div className="order-items">{order.items.map((item) => <p key={item.itemId}>{item.quantity} × {item.name} <b>{money(item.unitPrice * item.quantity)}</b></p>)}</div>{order.discount > 0 && <div className="bill-row order-discount"><span>Offer {order.offerCode}</span><b>−{money(order.discount)}</b></div>}<div className="order-total"><span>{order.paymentMethod} · {paymentStatusNames[order.paymentStatus] || order.paymentStatus}</span><b>{money(order.total)}</b></div>{order.status === 'awaiting_payment' && <p className="payment-review-note">Your pickup token is reserved. The cafe will confirm your UPI payment before preparing the order.</p>}</article>;
        })}</div> : <div className="empty-state orders-empty"><span>🥡</span><h2>Your next favourite is waiting.</h2><p>Pick a canteen and your orders will show up here.</p><button className="button button-dark" onClick={goHome}>Explore canteens <span>↗</span></button></div>}
      </main>}

      {route === 'admin' && <main className="content-width orders-page admin-page">
        <button className="back-link" onClick={goHome}>← Back home</button>
        <div className="page-title"><span className="eyebrow">CAFE OWNER DASHBOARD</span><h1>Your cafe, <em>your call.</em></h1><p>{userCafe?.name || 'Your assigned cafe'} · Orders placed at your counter.</p></div>
        <div className="admin-summary"><div><span>ORDERS TODAY</span><b>{orders.filter((order) => new Date(order.createdAt).toDateString() === new Date().toDateString()).length}</b></div><div><span>PAYMENT CHECKS</span><b>{orders.filter((order) => order.status === 'awaiting_payment').length}</b></div><div><span>LUNCH QUEUE NOW</span><b>{orders.filter((order) => ['received', 'preparing'].includes(order.status)).length}</b></div><div><span>READY TO PICK UP</span><b>{orders.filter((order) => order.status === 'ready').length}</b></div></div>
        {orders.length ? <div className="orders-list">{orders.map((order) => <article className="order-card admin-order" key={order._id}><div className="order-card-top"><div><span className="eyebrow">PICKUP TOKEN</span><h3>{order.token}</h3></div><span className={`order-status status-${order.status}`}>{statusNames[order.status] || order.status}</span></div><p className="order-cafe">{order.customerName} · ID {order.studentId} <span>·</span> {new Date(order.createdAt).toLocaleTimeString()}</p><div className="order-items">{order.items.map((item) => <p key={item.itemId}>{item.quantity} × {item.name}</p>)}</div>{order.discount > 0 && <div className="bill-row order-discount"><span>Offer {order.offerCode}</span><b>−{money(order.discount)}</b></div>}<div className="order-total"><span>{order.paymentMethod} · {paymentStatusNames[order.paymentStatus] || order.paymentStatus}</span><b>{money(order.total)}</b></div>{order.status === 'awaiting_payment' && <p className="payment-review-note">Verify the amount in your cafe's UPI account before accepting this order.</p>}<div className="admin-order-actions">
          {order.status === 'awaiting_payment' && <button onClick={() => confirmOnlinePayment(order._id)}>Confirm payment & accept</button>}
          {order.status === 'received' && <button onClick={() => updateOrderStatus(order._id, 'preparing')}>Start preparing</button>}
          {order.status === 'preparing' && <button onClick={() => updateOrderStatus(order._id, 'ready')}>Mark ready</button>}
          {order.status === 'ready' && <button onClick={() => updateOrderStatus(order._id, 'completed')}>Mark picked up</button>}
          {['received', 'preparing'].includes(order.status) && <button className="cancel-order" onClick={() => updateOrderStatus(order._id, 'cancelled')}>Cancel</button>}
        </div></article>)}</div> : <div className="empty-state orders-empty"><span>☕</span><h2>It's quiet at the counter.</h2><p>New {userCafe?.name || 'cafe'} orders will appear here.</p></div>}
        <section className="inventory-section">
          <div className="inventory-heading"><div><span className="eyebrow">CAFE OPERATIONS</span><h2>Raw material <em>stock.</em></h2><p>Track supplies and spot low stock before the lunch rush.</p></div><span className="inventory-low-count">{inventory.filter((item) => item.quantity <= item.lowStockAt).length} LOW STOCK</span></div>
          <form className="inventory-form" onSubmit={addInventoryItem}>
            <label>MATERIAL<input value={inventoryForm.name} onChange={(event) => setInventoryForm({ ...inventoryForm, name: event.target.value })} placeholder="e.g. Tomatoes" required /></label>
            <label>QUANTITY<input type="number" min="0" step="0.1" value={inventoryForm.quantity} onChange={(event) => setInventoryForm({ ...inventoryForm, quantity: event.target.value })} required /></label>
            <label>UNIT<input value={inventoryForm.unit} onChange={(event) => setInventoryForm({ ...inventoryForm, unit: event.target.value })} placeholder="kg, L, pcs" required /></label>
            <label>LOW-STOCK AT<input type="number" min="0" step="0.1" value={inventoryForm.lowStockAt} onChange={(event) => setInventoryForm({ ...inventoryForm, lowStockAt: event.target.value })} required /></label>
            <button className="button button-dark">Add material <span>+</span></button>
          </form>
          {inventory.length ? <div className="inventory-list">{inventory.map((item) => {
            const low = item.quantity <= item.lowStockAt;
            return <article className="inventory-item" key={item.inventoryId}><div className="inventory-material"><span className="inventory-icon">◈</span><div><b>{item.name}</b><span>Reorder at {item.lowStockAt} {item.unit}</span></div></div><span className={`inventory-stock ${low ? 'stock-low' : ''}`}>{low ? 'LOW' : 'IN STOCK'}</span><div className="inventory-adjust"><button onClick={() => adjustInventory(item, -1)} aria-label={`Use one ${item.unit} of ${item.name}`}>−</button><b>{item.quantity} <span>{item.unit}</span></b><button onClick={() => adjustInventory(item, 1)} aria-label={`Restock one ${item.unit} of ${item.name}`}>+</button></div><button className="inventory-remove" onClick={() => removeInventoryItem(item)} aria-label={`Remove ${item.name}`}>×</button></article>;
          })}</div> : <div className="inventory-empty">No raw materials listed yet. Add your first stock item above.</div>}
        </section>
      </main>}

      {route === 'password' && <main className="content-width password-page"><button className="back-link" onClick={goHome}>← Back home</button><div className="page-title"><span className="eyebrow">ACCOUNT SETTINGS</span><h1>Keep your account <em>yours.</em></h1><p>Choose a password you haven't used elsewhere.</p></div><form className="password-form" onSubmit={submitPassword}><label>CURRENT PASSWORD<input type="password" autoComplete="current-password" value={passwordForm.currentPassword} onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })} required /></label><label>NEW PASSWORD<input type="password" minLength={8} autoComplete="new-password" value={passwordForm.newPassword} onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })} required /></label><button className="button button-dark" disabled={busy}>{busy ? 'Saving…' : 'Update password'} <span>↗</span></button></form></main>}

      <footer className="footer">
        <div className="content-width footer-main"><div className="footer-brand"><button className="brand" onClick={goHome}><img src="/images/logo.jpg" alt="" /><span>campus<span className="brand-accent">bite</span><small>GOOD FOOD. RIGHT AROUND CAMPUS.</small></span></button><p>A little more joy in every campus break.</p></div><div className="footer-links"><div><span>FIND YOUR FAVOURITE</span>{cafes.map((cafe) => <button key={cafe.id} onClick={() => openCafe(cafe.id)}>{cafe.name}</button>)}</div><div><span>NEED A HAND?</span><a href="mailto:support@campusbite.example?subject=CampusBite%20support">Email support</a><a href="tel:+911800123456">Call support</a><a href="mailto:complaints@campusbite.example?subject=CampusBite%20feedback">Feedback & complaints</a></div></div></div>
        <div className="content-width footer-bottom"><span>© {new Date().getFullYear()} CAMPUSBITE · MADE FOR CAMPUS LIFE</span><span>GOOD FOOD, GOOD BREAKS. ✳</span></div>
      </footer>

      {cartOpen && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setCartOpen(false); }}>
        <aside className="cart-drawer" aria-label="Your basket"><div className="drawer-heading"><div><span className="eyebrow">YOUR CAMPUSBITE ORDER</span><h2>Your <em>basket.</em></h2></div><button className="close-button" onClick={() => setCartOpen(false)} aria-label="Close basket">×</button></div>
          {cart.length ? <><div className="cart-cafe-label">{cafes.find((cafe) => cafe.id === cart[0].cafeId)?.name}</div><div className="cart-lines">{cart.map((item) => <div className="cart-line" key={item.itemId}><img className="cart-line-image" src={menuImage(item)} alt="" /><div className="cart-line-info"><b>{item.name}</b><span>{money(item.price)} each</span><div className="quantity-control"><button onClick={() => changeQuantity(item, -1)} aria-label={`Remove one ${item.name}`}>−</button><span>{item.quantity}</span><button onClick={() => changeQuantity(item, 1)} aria-label={`Add one ${item.name}`}>+</button></div></div><strong>{money(item.price * item.quantity)}</strong></div>)}</div>
            <section className="checkout-payment"><span className="checkout-label">CHOOSE HOW TO PAY</span>
              <button className={`payment-choice ${paymentMethod === 'cash' ? 'payment-choice-active' : ''}`} onClick={() => setPaymentMethod('cash')}><span className="payment-choice-icon">₹</span><span><b>Cash on delivery</b><small>Pay at the cafe when you pick up</small></span><i>{paymentMethod === 'cash' ? '●' : '○'}</i></button>
              <button className={`payment-choice ${paymentMethod === 'online' ? 'payment-choice-active' : ''}`} onClick={() => setPaymentMethod('online')}><span className="payment-choice-icon">↗</span><span><b>Online pay</b><small>Pay with a UPI app or scan a QR</small></span><i>{paymentMethod === 'online' ? '●' : '○'}</i></button>
              {paymentMethod === 'online' && <div className="online-methods"><span className="checkout-label">SELECT UPI PAYMENT METHOD</span><div><button type="button" className={onlineMethod === 'qr' ? 'online-method-active' : ''} onClick={() => setOnlineMethod('qr')}>▦ &nbsp; Scan QR</button><button type="button" className={onlineMethod === 'app' ? 'online-method-active' : ''} onClick={() => setOnlineMethod('app')}>↗ &nbsp; UPI app</button></div>{!currentUpiId && <p className="payment-config-note">Online pay needs this cafe's merchant UPI ID configured by its owner.</p>}</div>}
            </section>
            <form className="offer-box" onSubmit={applyOffer}><div><span className="offer-tag">10% OFF</span><div><b>A little off your order</b><small>Use code SAVE10 at checkout</small></div></div><div className="offer-input-row"><input value={offerInput} onChange={(event) => setOfferInput(event.target.value)} placeholder="Enter offer code" aria-label="Offer code" /><button type="submit">{appliedOffer ? 'Applied ✓' : 'Apply'}</button></div>{appliedOffer && <p className="offer-applied">SAVE10 applied — you saved {money(discount)}.</p>}</form>
            <div className="bill-row"><span>Food total · {cartCount} {cartCount === 1 ? 'item' : 'items'}</span><b>{money(cartTotal)}</b></div>{discount > 0 && <div className="bill-row order-discount"><span>10% off · SAVE10</span><b>−{money(discount)}</b></div>}<div className="bill-row bill-total"><span>Total to pay</span><b>{money(payableTotal)}</b></div>
            <button className="button button-primary checkout-button" disabled={placingOrder || (paymentMethod === 'online' && !currentUpiId)} onClick={checkout}>{placingOrder ? 'Preparing checkout…' : paymentMethod === 'cash' ? `Place order · ${money(payableTotal)}` : `Continue to ${onlineMethod === 'qr' ? 'QR payment' : 'UPI app'} · ${money(payableTotal)}`} <span>↗</span></button><p className="secure-note">✳ Online UPI payments are verified by the cafe before preparation.</p>
          </> : <div className="empty-cart"><span>🧺</span><h3>Your basket's taking a break.</h3><p>Add something delicious from a campus cafe.</p><button className="button button-dark" onClick={() => { setCartOpen(false); goHome(); }}>Explore canteens</button></div>}
        </aside>
      </div>}

      {lastOrder && <div className="modal-backdrop success-backdrop"><section className={`success-modal ${checkoutStep === 'payment' ? 'online-payment-modal' : ''}`}><button className="close-button" onClick={() => { setLastOrder(null); setRoute('orders'); loadOrders(); }} aria-label="Close checkout">×</button>{checkoutStep === 'payment' ? <>
        <div className="success-mark">{onlineMethod === 'qr' ? '▦' : '↗'}</div><span className="eyebrow">PAYMENT · {cafes.find((cafe) => cafe.id === lastOrder.cafeId)?.name}</span><h2>{onlineMethod === 'qr' ? <>Scan to<br /><em>pay securely.</em></> : <>Pay with your<br /><em>UPI app.</em></>}</h2><p>Pay exactly <b>{money(lastOrder.total)}</b> to {cafes.find((cafe) => cafe.id === lastOrder.cafeId)?.name}. Your pickup token is reserved while the cafe verifies the payment.</p>
        {onlineMethod === 'qr' ? <div className="upi-qr-wrap">{qrDataUrl ? <img src={qrDataUrl} alt={`UPI payment QR for ${money(lastOrder.total)}`} /> : <span>{orderUpiId ? 'Creating payment QR…' : 'Merchant UPI ID is not configured.'}</span>}<b>{money(lastOrder.total)}</b><small>Pay to {orderUpiId} · Scan using any UPI app</small></div> : <div className="upi-app-panel"><div className="upi-app-icon">₹</div><b>{orderUpiId}</b><span>Amount: {money(lastOrder.total)}</span><a className="button button-primary upi-launch" href={upiUri || undefined}>Open installed UPI app <span>↗</span></a><small>On mobile, your device will offer installed UPI apps. On desktop, scan the QR with your phone instead.</small>{qrDataUrl && <img src={qrDataUrl} alt={`UPI payment QR for ${money(lastOrder.total)}`} />}</div>}
        {!orderUpiId && <p className="payment-config-note">Set this cafe's <code>UPI_ID</code> on the backend to enable UPI payments.</p>}
        <div className="payment-verification-note">After paying, the cafe owner must verify the transfer in the merchant UPI account before the kitchen starts your order. This demo does not receive automatic bank confirmation.</div><button className="button button-dark success-button" onClick={() => setCheckoutStep('token')}>I have paid · Show pickup token <span>↗</span></button>
      </> : <>
        <div className="success-mark">{lastOrder.paymentMethod === 'Cash on delivery' ? '✓' : '₹'}</div><span className="eyebrow">ORDER PLACED · {cafes.find((cafe) => cafe.id === lastOrder.cafeId)?.name}</span><h2>{lastOrder.paymentMethod === 'Cash on delivery' ? <>Your meal will be<br /><em>prepared soon.</em></> : <>Your payment is<br /><em>being verified.</em></>}</h2><p>{lastOrder.paymentMethod === 'Cash on delivery' ? 'Pay at the cafe counter when you pick up your order.' : 'The cafe will verify your UPI transfer before preparing your order.'}</p><div className="pickup-token"><span>YOUR UNIQUE PICKUP TOKEN</span><b>{lastOrder.token}</b></div>
        <div className="success-receipt"><span>{lastOrderItemCount} {lastOrderItemCount === 1 ? 'item' : 'items'} · {lastOrder.paymentMethod}</span><b>{money(lastOrder.total)}</b></div>{lastOrder.discount > 0 && <p className="offer-applied">SAVE10 discount: −{money(lastOrder.discount)}</p>}<button className="button button-dark success-button" onClick={() => { setLastOrder(null); setRoute('orders'); loadOrders(); }}>View my orders <span>↗</span></button>
      </>}</section></div>}
    </div>
  );
}

export default App;
