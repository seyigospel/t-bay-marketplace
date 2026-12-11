import { useEffect, useMemo, useState } from 'react'
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendEmailVerification
} from 'firebase/auth'
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore'
import { auth, db } from './firebase'
import {
  Search, ShoppingBag, UserRound, Menu, X, ArrowUpRight, ArrowRight,
  ShieldCheck, Globe2, Sparkles, Store, Package, LayoutDashboard,
  Heart, SlidersHorizontal, Plus, Minus, Trash2, ChevronRight,
  ChartNoAxesCombined, ClipboardList, Users, Settings, LogOut
} from 'lucide-react'

const products = [
  { id: 1, name: 'The Forme Carryall', brand: 'ATELIER COLLECTION', category: 'Style', price: 185000, old: 220000, image: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&q=85', tag: 'EDITOR’S PICK', detail: 'A timeless everyday statement.' },
  { id: 2, name: 'Stillness Scented Candle', brand: 'MAISON & FORM', category: 'Home', price: 38500, image: 'https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=900&q=85', tag: 'NEW ARRIVAL', detail: 'A softer atmosphere, beautifully made.' },
  { id: 3, name: 'Contour Wireless Headphones', brand: 'STUDIO SOUND', category: 'Technology', price: 215000, image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=85', tag: 'MODERN ESSENTIAL', detail: 'Immersive sound, refined design.' },
  { id: 4, name: 'Botanical Skin Ritual', brand: 'THE DAILY RITUAL', category: 'Beauty', price: 52000, image: 'https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?auto=format&fit=crop&w=900&q=85', tag: 'CONSIDERED CARE', detail: 'A thoughtful edit for daily care.' },
  { id: 5, name: 'Sculpted Lounge Chair', brand: 'FORM LIVING', category: 'Home', price: 490000, image: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=85', tag: 'DESIGN OBJECT', detail: 'A considered piece for modern spaces.' },
  { id: 6, name: 'Everyday Timepiece', brand: 'HOUR & CO.', category: 'Style', price: 165000, image: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=900&q=85', tag: 'TIMELESS', detail: 'Understated design, lasting appeal.' },
  { id: 7, name: 'Studio Desk Speaker', brand: 'STUDIO SOUND', category: 'Technology', price: 128000, image: 'https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=900&q=85', tag: 'DESIGN & SOUND', detail: 'Beautiful sound for considered spaces.' },
  { id: 8, name: 'Signature Fragrance Set', brand: 'ATELIER SCENTS', category: 'Beauty', price: 74000, image: 'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=900&q=85', tag: 'GIFTING', detail: 'A memorable finishing touch.' }
]
const money = n => `₦${Number(n).toLocaleString('en-NG')}`

function App() {
  const [category, setCategory] = useState('All')
  const [query, setQuery] = useState('')
  const [cart, setCart] = useState([])
  const [saved, setSaved] = useState([])
  const [cartOpen, setCartOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [dashboard, setDashboard] = useState('Storefront')
  const [notice, setNotice] = useState('')
  const [email, setEmail] = useState('')
  const [subscribed, setSubscribed] = useState(false)
  const [authMode, setAuthMode] = useState('choose')
  const [authRole, setAuthRole] = useState('Buyer')
  const [authNotice, setAuthNotice] = useState('')
  const [authUser, setAuthUser] = useState(null)
  const [authProfile, setAuthProfile] = useState(null)
  const [authBusy, setAuthBusy] = useState(false)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async user => {
      setAuthUser(user)
      if (!user) {
        setAuthProfile(null)
        return
      }
      try {
        const profileSnapshot = await getDoc(doc(db, 'users', user.uid))
        setAuthProfile(profileSnapshot.exists() ? profileSnapshot.data() : null)
      } catch (error) {
        console.error('Could not load T BAY profile:', error)
        setAuthProfile(null)
      }
    })
    return unsubscribe
  }, [])

  const handleAuthSubmit = async event => {
    event.preventDefault()
    if (authBusy) return

    const form = event.currentTarget
    const formData = new FormData(form)
    const fullName = String(formData.get('fullName') || '').trim()
    const businessName = String(formData.get('businessName') || '').trim()
    const emailAddress = String(formData.get('email') || '').trim()
    const password = String(formData.get('password') || '')
    const role = authRole === 'Seller' ? 'seller' : 'buyer'

    setAuthBusy(true)
    setAuthNotice('')

    try {
      if (authMode === 'signup') {
        const credential = await createUserWithEmailAndPassword(auth, emailAddress, password)
        const user = credential.user

        try {
          await setDoc(doc(db, 'users', user.uid), {
            uid: user.uid,
            fullName,
            email: user.email,
            role,
            businessName: role === 'seller' ? businessName : '',
            accountStatus: role === 'seller' ? 'pending' : 'active',
            createdAt: serverTimestamp()
          })
        } catch (profileError) {
          await signOut(auth)
          throw new Error('Your login account was created, but your T BAY profile could not be saved. Please contact support before trying to register again. Details: ' + profileError.message)
        }

        try {
          await sendEmailVerification(user)
        } catch (verificationError) {
          console.error('Verification email could not be sent:', verificationError)
        }

        const profile = {
          uid: user.uid,
          fullName,
          email: user.email,
          role,
          businessName: role === 'seller' ? businessName : '',
          accountStatus: role === 'seller' ? 'pending' : 'active'
        }
        setAuthProfile(profile)
        setAuthNotice(
          role === 'seller'
            ? 'Seller registration received. Your account is pending review. Please check your email for a verification link.'
            : 'Your buyer account has been created. Please check your email for a verification link.'
        )
      } else {
        const credential = await signInWithEmailAndPassword(auth, emailAddress, password)
        const profileSnapshot = await getDoc(doc(db, 'users', credential.user.uid))

        if (!profileSnapshot.exists()) {
          await signOut(auth)
          throw new Error('Your account profile was not found. Please contact T BAY support.')
        }

        const profile = profileSnapshot.data()
        setAuthProfile(profile)
        setDashboard(profile.role === 'seller' ? 'Seller' : 'Buyer')
        setAccountOpen(false)
        setAuthMode('choose')
        setAuthNotice('')
      }
    } catch (error) {
      console.error('T BAY account error:', error)
      let message = error.message || 'Something went wrong. Please try again.'
      if (error.code === 'auth/email-already-in-use') message = 'An account already exists with this email. Please sign in instead.'
      if (error.code === 'auth/invalid-email') message = 'Please enter a valid email address.'
      if (error.code === 'auth/weak-password') message = 'Please choose a stronger password with at least 8 characters.'
      if (error.code === 'auth/invalid-credential' || error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') message = 'Email or password is incorrect.'
      if (error.code === 'auth/too-many-requests') message = 'Too many attempts. Please wait a little and try again.'
      if (error.code === 'permission-denied') message = 'Firebase blocked the profile save. Please check that your Firestore rules have been published.'
      setAuthNotice(message)
    } finally {
      setAuthBusy(false)
    }
  }

  const handleSignOut = async () => {
    try {
      await signOut(auth)
      setDashboard('Storefront')
      setAccountOpen(false)
      setAuthMode('choose')
      setAuthNotice('You have signed out of T BAY.')
      flash('You have signed out.')
    } catch (error) {
      setAuthNotice('Could not sign out. Please try again.')
    }
  }

  const visibleProducts = useMemo(() => products.filter(p =>
    (category === 'All' || p.category === category) &&
    `${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(query.toLowerCase())
  ), [category, query])

  const count = cart.reduce((sum, item) => sum + item.qty, 0)
  const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0)
  const flash = message => { setNotice(message); window.clearTimeout(window.__tbTimer); window.__tbTimer = window.setTimeout(() => setNotice(''), 2600) }
  const add = product => {
    setCart(current => current.some(x => x.id === product.id)
      ? current.map(x => x.id === product.id ? { ...x, qty: x.qty + 1 } : x)
      : [...current, { ...product, qty: 1 }])
    flash(`${product.name} added to your bag`)
  }
  const changeQty = (id, delta) => setCart(current => current.map(x => x.id === id ? { ...x, qty: x.qty + delta } : x).filter(x => x.qty > 0))
  const toggleSaved = id => setSaved(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id])

  return <div className="app">
    <div className="announcement">A CONSIDERED COLLECTION OF EXCEPTIONAL FINDS <span>✦</span> WELCOME TO T BAY</div>
    <header className="site-header">
      <div className="header-inner">
        <button className="mobile-toggle icon-button" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle navigation">{mobileOpen ? <X /> : <Menu />}</button>
        <nav className={`main-nav ${mobileOpen ? 'open' : ''}`}>
          <a href="#discover" onClick={() => setMobileOpen(false)}>Discover</a>
          <a href="#collections" onClick={() => setMobileOpen(false)}>Collections</a>
          <a href="#our-standard" onClick={() => setMobileOpen(false)}>Our standard</a>
          <a href="#sell" onClick={() => setMobileOpen(false)}>Sell with us</a>
        </nav>
        <a className="brand" href="#" aria-label="T BAY Market Place home"><span>T BAY</span><small>MARKET PLACE</small></a>
        <div className="header-actions">
          <button className="icon-button account-button" onClick={() => setAccountOpen(true)}><UserRound /><span>ACCOUNT</span></button>
          <button className="icon-button bag-button" onClick={() => setCartOpen(true)}><ShoppingBag /><span>BAG</span><b>{count}</b></button>
        </div>
      </div>
    </header>

    {dashboard === 'Storefront' ? <>
      <main>
        <section className="hero">
          <div className="hero-shade" />
          <div className="hero-content">
            <div className="eyebrow"><i /> A WORLD OF DISTINCTION</div>
            <h1>Discover more.<br /><em>Shop without limits.</em></h1>
            <p>A premium destination for remarkable products, trusted businesses and independent makers. Discover a world of quality, brought together in one place.</p>
            <div className="hero-buttons"><a className="button gold-button" href="#discover">EXPLORE THE MARKETPLACE <ArrowUpRight size={15} /></a><a className="button ghost-button" href="#sell">BECOME A SELLER</a></div>
            <div className="hero-footnote">CURATED DISCOVERIES <span>·</span> TRUSTED SELLERS <span>·</span> GLOBAL POSSIBILITIES</div>
          </div>
          <div className="hero-index">01 — T BAY GLOBAL</div>
        </section>

        <div className="trust-bar">
          <span><ShieldCheck /> TRUST-FOCUSED MARKETPLACE</span><span><Globe2 /> GLOBAL AMBITION</span><span><Sparkles /> CONSIDERED DISCOVERY</span><span><Store /> SELLER OPPORTUNITY</span>
        </div>

        <section className="section collections" id="collections">
          <div className="section-heading"><div><div className="kicker">EXPLORE BY INTEREST</div><h2>Worlds worth discovering.</h2></div><p>From everyday refinement to statement pieces, explore collections shaped around the way you live.</p></div>
          <div className="category-grid">
            {[
              ['Style','Style & Fashion','Personal style','photo-1483985988355-763728e1935b'],
              ['Home','Home & Living','Thoughtful living','photo-1600210492486-724fe5c67fb0'],
              ['Technology','Technology','Modern essentials','photo-1498049794561-7780e7231661'],
              ['Beauty','Beauty & Wellness','Everyday rituals','photo-1608248543803-ba4f8c70ae0b']
            ].map(([key,title,sub,img],i)=><button className="category-tile" key={key} onClick={() => {setCategory(key);document.getElementById('discover').scrollIntoView({behavior:'smooth'})}}>
              <img src={`https://images.unsplash.com/${img}?auto=format&fit=crop&w=850&q=85`} alt="" /><span className="tile-shade" /><span className="tile-copy"><small>0{i+1} / {sub}</small><strong>{title}</strong><em>EXPLORE COLLECTION <ArrowUpRight size={13}/></em></span>
            </button>)}
          </div>
        </section>

        <section className="section product-section" id="discover">
          <div className="section-heading"><div><div className="kicker">THE T BAY EDIT</div><h2>Selected for a reason.</h2></div><p>A marketplace preview of distinctive finds. Explore the collection and add your favourites to your bag.</p></div>
          <div className="catalog-tools">
            <div className="filter-list">{['All','Style','Home','Technology','Beauty'].map(c=><button key={c} className={category===c?'selected':''} onClick={()=>setCategory(c)}>{c==='All'?'ALL FINDS':c.toUpperCase()}</button>)}</div>
            <label className="search-box"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search the collection" /></label>
          </div>
          <div className="product-grid">
            {visibleProducts.map(p=><article className="product-card" key={p.id}>
              <div className="product-image"><img src={p.image} alt={p.name} loading="lazy"/><span className="product-tag">{p.tag}</span><button className={`save-button ${saved.includes(p.id)?'saved':''}`} onClick={()=>toggleSaved(p.id)} aria-label="Save product"><Heart size={17} fill={saved.includes(p.id)?'currentColor':'none'}/></button><button className="add-button" onClick={()=>add(p)}>ADD TO BAG <Plus size={14}/></button></div>
              <div className="product-details"><small>{p.brand}</small><h3>{p.name}</h3><strong>{money(p.price)}</strong><p>{p.detail}</p></div>
            </article>)}
          </div>
          {visibleProducts.length===0 && <div className="no-results">No products match that search. Try another term or category.</div>}
          <p className="demo-note">PRODUCTS AND PRICES SHOWN ARE SAMPLE DEMONSTRATION CONTENT.</p>
        </section>

        <section className="editorial">
          <div className="editorial-image" />
          <div className="editorial-content"><div className="eyebrow"><i/> MORE THAN A MARKETPLACE</div><h2>Commerce,<br/><em>with a point of view.</em></h2><p>We believe a marketplace can feel personal, considered and full of possibility. T BAY brings ambitious businesses and curious customers together through a more elevated way to discover and trade.</p><a href="#our-standard" className="text-link">DISCOVER OUR APPROACH <ArrowRight size={15}/></a></div>
        </section>

        <section className="section standard" id="our-standard">
          <div className="section-heading"><div><div className="kicker">THE T BAY STANDARD</div><h2>Confidence in every connection.</h2></div><p>A premium experience is built on more than appearance. It is built on the quality of every interaction.</p></div>
          <div className="standard-grid"><div><b>01</b><h3>People before products</h3><p>We put the relationship between customers and trusted sellers at the heart of the experience.</p></div><div><b>02</b><h3>Quality in the details</h3><p>Clear product stories, thoughtful presentation and transparent information help people choose well.</p></div><div><b>03</b><h3>Opportunity without borders</h3><p>A platform designed to help ambitious businesses reach customers and grow beyond their immediate market.</p></div></div>
        </section>

        <section className="seller-band" id="sell"><div className="kicker">FOR AMBITIOUS BUSINESSES</div><h2>Your next chapter starts here.</h2><p>Bring your brand to a marketplace built for discovery. Introduce your products to customers who value quality, originality and service.</p><button className="button gold-button" onClick={()=>setAccountOpen(true)}>EXPLORE SELLER OPPORTUNITIES <ArrowUpRight size={15}/></button></section>

        <section className="newsletter"><div className="kicker">THE T BAY JOURNAL</div><h2>A little inspiration, delivered.</h2><p>Be first to discover new collections, independent brands and marketplace stories.</p><form onSubmit={e=>{e.preventDefault();setSubscribed(true);setEmail('')}}><input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="Your email address"/><button type="submit">JOIN THE LIST <ArrowRight size={14}/></button></form>{subscribed&&<small className="success-message">Thank you. Newsletter registration will activate when the backend is connected.</small>}</section>
      </main>
      <footer className="footer"><div className="footer-main"><div className="footer-brand"><a className="brand" href="#"><span>T BAY</span><small>MARKET PLACE</small></a><p>Your world. Your marketplace. A global destination for distinctive finds, trusted sellers and considered discovery.</p></div><div><h4>DISCOVER</h4><a href="#collections">Collections</a><a href="#discover">Featured finds</a><a href="#our-standard">Our standard</a></div><div><h4>PARTNER WITH US</h4><a href="#sell">Sell on T BAY</a><a href="#sell">Seller opportunities</a><a href="mailto:partnerships@tbaymarketplace.com">Partnerships</a></div><div><h4>WE ARE HERE</h4><a href="mailto:hello@tbaymarketplace.com">Contact</a><a href="#our-standard">Our promise</a><a href="#">Back to top ↑</a></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} T BAY MARKET PLACE. ALL RIGHTS RESERVED.</span><span>BUILT FOR DISCOVERY. MADE FOR POSSIBILITY.</span></div></footer>
    </> : <Dashboard role={dashboard} onBack={()=>setDashboard('Storefront')} onSignOut={handleSignOut} />}

    {accountOpen && <div className="modal-backdrop" onClick={()=>setAccountOpen(false)}>
      <div className="account-modal account-modal-updated" onClick={e=>e.stopPropagation()}>
        <button className="modal-close" onClick={()=>{setAccountOpen(false);setAuthMode('choose');setAuthNotice('')}} aria-label="Close account window"><X/></button>
        <div className="kicker">WELCOME TO T BAY</div>
        {authUser && authProfile ? <>
          <h2>Welcome, {authProfile.fullName}.</h2>
          <p>
            {authProfile.role === 'seller'
              ? `Seller account · ${authProfile.accountStatus === 'pending' ? 'Pending review' : 'Active'}`
              : 'Your T BAY buyer account is ready.'}
          </p>
          <div className="role-options">
            <button onClick={() => { setDashboard(authProfile.role === 'seller' ? 'Seller' : 'Buyer'); setAccountOpen(false) }}>
              <LayoutDashboard/><span><b>Open my dashboard</b><small>View your T BAY account space</small></span><ChevronRight/>
            </button>
          </div>
          <button className="auth-role-change" onClick={handleSignOut}>Sign out</button>
        </> : authMode === 'choose' ? <>
          <h2>Your place in T BAY.</h2>
          <p>Choose how you would like to experience our marketplace.</p>
          <div className="role-options">
            <button onClick={()=>{setAuthRole('Buyer');setAuthMode('signup');setAuthNotice('')}}><UserRound/><span><b>Create a buyer account</b><small>Shop, save favourites and track orders</small></span><ChevronRight/></button>
            <button onClick={()=>{setAuthRole('Seller');setAuthMode('signup');setAuthNotice('')}}><Store/><span><b>Register as a seller</b><small>Introduce your business and products</small></span><ChevronRight/></button>
          </div>
          <div className="auth-switch">Already have an account? <button onClick={()=>{setAuthRole('Buyer');setAuthMode('login');setAuthNotice('')}}>Sign in</button></div>
          <button className="admin-preview-link" onClick={()=>{setDashboard('Admin');setAccountOpen(false)}}>Open administrator interface preview</button>
          <small className="modal-footnote">Buyer accounts are activated on registration. Seller accounts remain pending review until approved. Administrator access is not available through public registration.</small>
        </> : <>
          <button className="auth-back" onClick={()=>{setAuthMode('choose');setAuthNotice('')}}>← Back to account options</button>
          <h2>{authMode === 'login' ? 'Welcome back.' : authRole === 'Seller' ? 'Start your store.' : 'Create your account.'}</h2>
          <p>{authMode === 'login' ? 'Sign in to continue to your T BAY account.' : authRole === 'Seller' ? 'Tell us a little about yourself and your business.' : 'Join T BAY and make every discovery count.'}</p>
          <form className="auth-form" onSubmit={handleAuthSubmit}>
            {authMode === 'signup' && <label>Full name<input name="fullName" required type="text" placeholder="Your full name" autoComplete="name"/></label>}
            {authMode === 'signup' && authRole === 'Seller' && <label>Business / store name<input name="businessName" required type="text" placeholder="Your store name" autoComplete="organization"/></label>}
            <label>Email address<input name="email" required type="email" placeholder="you@example.com" autoComplete="email"/></label>
            <label>Password<input name="password" required type="password" minLength="8" placeholder="At least 8 characters" autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}/></label>
            {authMode === 'signup' && <label className="auth-check"><input type="checkbox" required/> <span>I agree to the T BAY terms and privacy policy.</span></label>}
            <button className="button gold-button auth-submit" type="submit" disabled={authBusy}>{authBusy ? 'PLEASE WAIT…' : authMode === 'login' ? 'SIGN IN' : authRole === 'Seller' ? 'SUBMIT SELLER REGISTRATION' : 'CREATE BUYER ACCOUNT'} <ArrowRight size={15}/></button>
          </form>
          {authNotice && <div className="auth-notice" role="status">{authNotice}</div>}
          <div className="auth-switch">{authMode === 'login' ? 'New to T BAY?' : 'Already registered?'} <button onClick={()=>{setAuthMode(authMode === 'login' ? 'signup' : 'login');setAuthNotice('')}}>{authMode === 'login' ? 'Create an account' : 'Sign in'}</button></div>
          {authMode === 'signup' && <button className="auth-role-change" onClick={()=>setAuthRole(authRole === 'Seller' ? 'Buyer' : 'Seller')}>Switch to {authRole === 'Seller' ? 'buyer' : 'seller'} registration</button>}
        </>}
      </div>
    </div>}

    <div className={`cart-backdrop ${cartOpen?'visible':''}`} onClick={()=>setCartOpen(false)} />
    <aside className={`cart-drawer ${cartOpen?'open':''}`}><div className="drawer-heading"><div><div className="kicker">YOUR SELECTION</div><h2>Shopping bag <span>({count})</span></h2></div><button className="icon-button dark-icon" onClick={()=>setCartOpen(false)}><X/></button></div>
      {cart.length===0?<div className="empty-cart"><ShoppingBag size={34}/><h3>Your bag is waiting.</h3><p>Discover something exceptional and it will appear here.</p><button className="button gold-button" onClick={()=>setCartOpen(false)}>CONTINUE DISCOVERING</button></div>:<><div className="cart-lines">{cart.map(item=><div className="cart-line" key={item.id}><img src={item.image} alt=""/><div className="cart-line-info"><small>{item.brand}</small><h3>{item.name}</h3><strong>{money(item.price)}</strong><div className="qty"><button onClick={()=>changeQty(item.id,-1)}><Minus size={12}/></button><span>{item.qty}</span><button onClick={()=>changeQty(item.id,1)}><Plus size={12}/></button><button className="remove-item" onClick={()=>changeQty(item.id,-item.qty)}><Trash2 size={13}/></button></div></div></div>)}</div><div className="cart-summary"><div><span>Estimated subtotal</span><b>{money(total)}</b></div><p>Delivery and final charges are calculated at checkout.</p><button className="button gold-button full-button" onClick={()=>flash('Secure checkout will be enabled after payment integration.')}>CONTINUE TO CHECKOUT <ArrowRight size={15}/></button></div></>}
    </aside>
    {notice && <div className="toast">{notice}</div>}
  </div>
}

function Dashboard({role,onBack,onSignOut}) {
  const [tab,setTab]=useState('Overview')
  const isAdmin=role==='Admin', isSeller=role==='Seller'
  const title=isAdmin?'Marketplace administration':isSeller?'Seller workspace':'Your buyer space'
  const links=isAdmin?['Overview','Orders','Sellers','Products','Settings']:isSeller?['Overview','My products','Orders','Store profile']:['Overview','My orders','Saved items','Profile']
  return <div className="dashboard-shell">
    <aside className="dash-sidebar"><a className="brand" href="#" onClick={e=>{e.preventDefault();onBack()}}><span>T BAY</span><small>MARKET PLACE</small></a><div className="dash-label">{role.toUpperCase()} MENU</div>{links.map((l,i)=><button key={l} className={tab===l?'active':''} onClick={()=>setTab(l)}>{i===0?<LayoutDashboard/>:i===1?<Package/>:i===2?<ClipboardList/>:i===3?<Users/>:<Settings/>}{l}</button>)}<button className="back-store" onClick={onBack}><ArrowRight/> Back to storefront</button></aside>
    <main className="dash-main"><div className="dash-top"><div><div className="kicker">T BAY / {role.toUpperCase()}</div><h1>{title}</h1></div><div className="dash-top-actions"><button className="button dark-button" onClick={onBack}>VIEW STOREFRONT <ArrowUpRight size={14}/></button>{role !== 'Admin' && <button className="button dark-button" onClick={onSignOut}>SIGN OUT <LogOut size={14}/></button>}</div></div>
      <div className="dash-welcome"><div><small>YOUR T BAY CONTROL CENTRE</small><h2>{tab==='Overview'?'Welcome to your next chapter.':tab}</h2><p>{isAdmin ? 'Administrator interface preview only. Public registration cannot grant administrator access.' : isSeller ? 'Your seller workspace. Seller access remains subject to account review.' : 'Your buyer workspace. Account services will expand as marketplace features are connected.'}</p></div><Sparkles/></div>
      <div className="stat-grid">{(isAdmin?[['Gross marketplace volume','₦0','Demo data'],['Active sellers','0','Awaiting onboarding'],['Orders today','0','No live orders'],['Products listed','0','Awaiting listings']]:isSeller?[['Store sales','₦0','Demo data'],['Active listings','0','Add your first product'],['Orders to fulfil','0','No live orders'],['Store visits','0','Analytics coming']]:[['Total orders','0','Your purchases'],['Saved items','0','Your shortlist'],['Rewards balance','₦0','Coming soon'],['Account status','Guest','Sign in to continue']]).map(([label,value,sub])=><div className="stat-card" key={label}><small>{label}</small><strong>{value}</strong><span>{sub}</span></div>)}</div>
      <div className="dash-lower"><section className="dash-panel"><div className="panel-head"><h3>{isAdmin?'Marketplace activity':isSeller?'Recent store orders':'Recent orders'}</h3><span>PREVIEW</span></div><div className="empty-state"><ClipboardList/><b>No live activity yet</b><p>{isAdmin?'New orders, seller applications and marketplace events will appear here.':isSeller?'Customer orders will appear here after your store is activated.':'Your purchases and delivery updates will appear here.'}</p></div></section><section className="dash-panel"><div className="panel-head"><h3>Quick actions</h3><span>SHORTCUTS</span></div><div className="quick-actions">{(isAdmin?['Review seller applications','Manage product catalogue','View all orders']:isSeller?['Add a product','Manage listings','View store profile']:['Browse marketplace','Explore collections','Manage saved items']).map(a=><button key={a} onClick={()=>setTab(a)}>{a}<ArrowUpRight size={14}/></button>)}</div></section></div>
      <div className="preview-warning"><ShieldCheck size={17}/><span><b>Preview environment.</b> Authentication and account profiles are connected. Product listings, orders, payment processing and administrator approval still need their own secure implementation.</span></div>
    </main>
  </div>
}

export default App
