import { useEffect, useMemo, useState } from "react";
import { BrowserRouter, Routes, Route, Link, useNavigate, useParams } from "react-router-dom";
import { Alert, Badge, Button, Card, Col, Container, Form, Modal, Nav, Navbar, Row, Spinner, Table } from "react-bootstrap";

const API = "https://dummyjson.com";
const money = (n) => `$${Number(n || 0).toFixed(2)}`;
const readStore = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
const saveStore = (key, value) => localStorage.setItem(key, JSON.stringify(value));

function App() {
  const [user, setUser] = useState(() => readStore("shopwave_user", null));
  const [cart, setCart] = useState(() => readStore("shopwave_cart", []));
  const [favorites, setFavorites] = useState(() => readStore("shopwave_favorites", []));
  const [toast, setToast] = useState("");
  const isAdmin = user?.role === "admin";

  useEffect(() => saveStore("shopwave_user", user), [user]);
  useEffect(() => saveStore("shopwave_cart", cart), [cart]);
  useEffect(() => saveStore("shopwave_favorites", favorites), [favorites]);

  function notify(message) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2400);
  }
  function addToCart(product) {
    setCart(old => {
      const found = old.find(item => item.id === product.id);
      return found ? old.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item)
        : [...old, { ...product, quantity: 1 }];
    });
    notify("Added to your cart");
  }
  function toggleFavorite(product) {
    const exists = favorites.some(item => item.id === product.id);
    setFavorites(old => exists ? old.filter(item => item.id !== product.id) : [...old, product]);
    notify(exists ? "Removed from favorites" : "Saved to favorites");
  }
  function changeQty(id, delta) {
    setCart(old => old.map(item => item.id === id ? { ...item, quantity: Math.max(1, item.quantity + delta) } : item));
  }
  function removeCartItem(id) { setCart(old => old.filter(item => item.id !== id)); }
  function logout() { setUser(null); notify("You have signed out"); }

  return <BrowserRouter>
    <div className="app-shell">
      <StoreNav user={user} cartCount={cart.reduce((s, x) => s + x.quantity, 0)} favoriteCount={favorites.length} onLogout={logout} />
      {toast && <div className="toast-note"><i className="bi bi-check-circle-fill me-2"></i>{toast}</div>}
      <Routes>
        <Route path="/" element={<Home onAdd={addToCart} favorites={favorites} onFavorite={toggleFavorite} />} />
        <Route path="/login" element={<Login onLogin={(u) => { setUser(u); notify(`Welcome, ${u.firstName || u.username}!`); }} />} />
        <Route path="/product/:id" element={<ProductDetails onAdd={addToCart} favorites={favorites} onFavorite={toggleFavorite} />} />
        <Route path="/cart" element={<Cart cart={cart} changeQty={changeQty} remove={removeCartItem} onCheckout={() => notify("Demo checkout: no payment was charged.")} />} />
        <Route path="/favorites" element={<ProductGridPage title="Your favorites" products={favorites} onAdd={addToCart} favorites={favorites} onFavorite={toggleFavorite} />} />
        <Route path="/admin" element={isAdmin ? <AdminDashboard /> : <AccessDenied />} />
        <Route path="*" element={<Home onAdd={addToCart} favorites={favorites} onFavorite={toggleFavorite} />} />
      </Routes>
      <Footer />
    </div>
  </BrowserRouter>;
}

function StoreNav({ user, cartCount, favoriteCount, onLogout }) {
  return <Navbar expand="lg" className="site-nav" sticky="top">
    <Container>
      <Navbar.Brand as={Link} to="/" className="brand"><span className="brand-mark">S</span> shopwave<span className="brand-dot">.</span></Navbar.Brand>
      <Navbar.Toggle aria-controls="main-nav" />
      <Navbar.Collapse id="main-nav">
        <Nav className="mx-auto nav-links">
          <Nav.Link as={Link} to="/">Shop</Nav.Link>
          <Nav.Link as={Link} to="/favorites">Favorites <span className="nav-count">{favoriteCount}</span></Nav.Link>
          {user?.role === "admin" && <Nav.Link as={Link} to="/admin">Admin dashboard</Nav.Link>}
        </Nav>
        <div className="nav-actions">
          <Link className="icon-link" to="/cart" aria-label="Shopping cart"><i className="bi bi-bag"></i><span className="nav-count">{cartCount}</span></Link>
          {user ? <><span className="hello-user">Hi, {user.firstName || user.username}</span><Button size="sm" variant="outline-dark" onClick={onLogout}>Sign out</Button></>
            : <Button as={Link} to="/login" className="dark-btn" size="sm">Sign in</Button>}
        </div>
      </Navbar.Collapse>
    </Container>
  </Navbar>;
}

function Home({ onAdd, favorites, onFavorite }) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState("default");
  const [page, setPage] = useState(0);
  const limit = 12;

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch(`${API}/products?limit=0`).then(r => { if (!r.ok) throw new Error("Products could not be loaded"); return r.json(); }),
      fetch(`${API}/products/categories`).then(r => r.json())
    ]).then(([p, c]) => { if (active) { setProducts(p.products || []); setCategories(c); } })
      .catch(e => setError(e.message || "Something went wrong"))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => {
    let list = products.filter(p => p.title.toLowerCase().includes(search.toLowerCase()));
    if (category) list = list.filter(p => p.category === category);
    if (sort === "price-low") list.sort((a,b) => a.price-b.price);
    if (sort === "price-high") list.sort((a,b) => b.price-a.price);
    if (sort === "rating") list.sort((a,b) => b.rating-a.rating);
    return list;
  }, [products, search, category, sort]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / limit));
  const visible = filtered.slice(page * limit, (page + 1) * limit);

  return <main>
    <section className="hero">
      <Container>
        <Row className="align-items-center g-4">
          <Col lg={7}>
            <span className="eyebrow"><span className="eyebrow-dot"></span> YOUR EVERYDAY EDIT</span>
            <h1>Good things.<br/><em>Great finds.</em></h1>
            <p className="hero-copy">A little something for every version of you. Explore the pieces you'll love, all in one place.</p>
            <Button href="#shop" className="dark-btn hero-btn">Explore collection <i className="bi bi-arrow-down-right ms-2"></i></Button>
          </Col>
          <Col lg={5}>
            <div className="hero-art">
              <div className="hero-circle"></div>
              <div className="hero-sticker">FIND<br/>YOUR<br/>FAVORITE <i className="bi bi-stars"></i></div>
              <div className="hero-caption">New season<br/>new favorites.</div>
              <div className="hero-number">01 / 04</div>
            </div>
          </Col>
        </Row>
      </Container>
    </section>
    <section className="shop-section" id="shop">
      <Container>
        <div className="section-heading">
          <div><span className="eyebrow">THE GOOD STUFF</span><h2>Shop the collection<span className="brand-dot">.</span></h2></div>
          <span className="result-count">{filtered.length} products</span>
        </div>
        <Row className="filter-row g-2 align-items-center">
          <Col md={5}><div className="search-box"><i className="bi bi-search"></i><Form.Control value={search} onChange={e => {setSearch(e.target.value);setPage(0);}} placeholder="Search for something good..." /></div></Col>
          <Col xs={6} md={3}><Form.Select value={category} onChange={e => {setCategory(e.target.value);setPage(0);}}><option value="">All categories</option>{categories.map(c => <option key={typeof c === "string" ? c : c.slug} value={typeof c === "string" ? c : c.slug}>{typeof c === "string" ? c : c.name}</option>)}</Form.Select></Col>
          <Col xs={6} md={4}><Form.Select value={sort} onChange={e => setSort(e.target.value)}><option value="default">Sort: Featured</option><option value="price-low">Price: Low to high</option><option value="price-high">Price: High to low</option><option value="rating">Top rated</option></Form.Select></Col>
        </Row>
        {loading ? <div className="loading-state"><Spinner animation="border" /><p>Finding the good stuff...</p></div> :
          error ? <Alert variant="danger">{error}</Alert> :
          <ProductGridPage products={visible} onAdd={onAdd} favorites={favorites} onFavorite={onFavorite} />}
        {!loading && !error && <div className="pagination-row">
          <Button variant="outline-dark" disabled={page === 0} onClick={() => {setPage(p => p-1);document.getElementById("shop")?.scrollIntoView();}}><i className="bi bi-arrow-left me-2"></i>Previous</Button>
          <span>Page {page+1} of {pageCount}</span>
          <Button variant="outline-dark" disabled={page >= pageCount-1} onClick={() => {setPage(p => p+1);document.getElementById("shop")?.scrollIntoView();}}>Next<i className="bi bi-arrow-right ms-2"></i></Button>
        </div>}
      </Container>
    </section>
    <section className="bottom-banner"><Container><span>GOOD FINDS, GOOD FEELING.</span><h2>Your next favorite<br/>is waiting.</h2><a href="#shop">Keep exploring <i className="bi bi-arrow-up-right"></i></a></Container></section>
  </main>;
}

function ProductGridPage({ title, products, onAdd, favorites, onFavorite }) {
  if (!products.length) return <div className="empty-state"><i className="bi bi-heart"></i><h4>{title || "No products found"}</h4><p>Try another search or category.</p></div>;
  return <Row className="g-4 product-grid">{products.map((p, i) => <Col key={p.id} xs={6} md={4} lg={3}>
    <ProductCard product={p} index={i} onAdd={onAdd} favorite={favorites.some(f => f.id === p.id)} onFavorite={onFavorite} />
  </Col>)}</Row>;
}
function ProductCard({ product, index, onAdd, favorite, onFavorite }) {
  return <Card className="product-card h-100">
    <div className="product-image-wrap">
      <Link to={`/product/${product.id}`}><Card.Img variant="top" src={product.thumbnail || product.images?.[0]} alt={product.title} loading="lazy" /></Link>
      <button className={`favorite-btn ${favorite ? "is-favorite" : ""}`} onClick={() => onFavorite(product)} aria-label="Toggle favorite"><i className={`bi ${favorite ? "bi-heart-fill" : "bi-heart"}`}></i></button>
      {index === 0 && <span className="product-tag">GOOD PICK</span>}
    </div>
    <Card.Body>
      <div className="product-category">{product.category}</div>
      <Card.Title as={Link} to={`/product/${product.id}`} className="product-title">{product.title}</Card.Title>
      <div className="product-meta"><span>{money(product.price)}</span><span><i className="bi bi-star-fill"></i> {product.rating?.toFixed(1) || "—"}</span></div>
      <Button className="add-btn w-100" onClick={() => onAdd(product)}>Add to bag <i className="bi bi-plus-lg ms-2"></i></Button>
    </Card.Body>
  </Card>;
}

function ProductDetails({ onAdd, favorites, onFavorite }) {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { fetch(`${API}/products/${id}`).then(r => r.json()).then(setProduct).finally(() => setLoading(false)); }, [id]);
  if (loading) return <div className="loading-state"><Spinner animation="border"/></div>;
  if (!product?.id) return <Container className="py-5">Product not found.</Container>;
  const favorite = favorites.some(f => f.id === product.id);
  return <Container className="detail-page"><Link to="/" className="back-link"><i className="bi bi-arrow-left"></i> Back to shop</Link>
    <Row className="g-5 align-items-center"><Col md={6}><div className="detail-image"><img src={product.images?.[0] || product.thumbnail} alt={product.title}/></div></Col>
    <Col md={6}><span className="eyebrow">{product.category}</span><h1>{product.title}</h1><div className="detail-rating"><i className="bi bi-star-fill"></i> {product.rating} · {product.stock} in stock</div><h2 className="detail-price">{money(product.price)}</h2><p className="detail-description">{product.description}</p><div className="d-flex gap-2 flex-wrap"><Button className="dark-btn px-4" onClick={() => onAdd(product)}>Add to bag <i className="bi bi-bag-plus ms-2"></i></Button><Button variant="outline-dark" onClick={() => onFavorite(product)}><i className={`bi ${favorite ? "bi-heart-fill" : "bi-heart"} me-2`}></i>{favorite ? "Saved" : "Add to favorites"}</Button></div></Col></Row>
  </Container>;
}

function Cart({ cart, changeQty, remove, onCheckout }) {
  const total = cart.reduce((s, p) => s + p.price * p.quantity, 0);
  return <Container className="content-page"><span className="eyebrow">YOUR PICKS</span><h1 className="page-title">Shopping bag<span className="brand-dot">.</span></h1>
    {!cart.length ? <div className="empty-state"><i className="bi bi-bag"></i><h4>Your bag is taking a little break.</h4><p>Find something you'll love.</p><Button as={Link} to="/" className="dark-btn">Start shopping</Button></div> :
    <Row className="g-4"><Col lg={8}>{cart.map(item => <div className="cart-item" key={item.id}><img src={item.thumbnail || item.images?.[0]} alt={item.title}/><div className="cart-info"><Link to={`/product/${item.id}`}>{item.title}</Link><span>{money(item.price)}</span><div className="quantity-control"><button onClick={() => changeQty(item.id,-1)}>-</button><span>{item.quantity}</span><button onClick={() => changeQty(item.id,1)}>+</button></div></div><Button variant="link" className="remove-btn" onClick={() => remove(item.id)}><i className="bi bi-trash"></i></Button></div>)}</Col>
      <Col lg={4}><div className="order-summary"><h4>Order summary</h4><div><span>Subtotal</span><strong>{money(total)}</strong></div><div><span>Shipping</span><span>Calculated at checkout</span></div><hr/><div className="summary-total"><span>Total</span><strong>{money(total)}</strong></div><Button className="dark-btn w-100 mt-3" onClick={onCheckout}>Continue to checkout <i className="bi bi-arrow-right ms-2"></i></Button><small>Demo checkout only. No payment is collected.</small></div></Col></Row>}
  </Container>;
}

function Login({ onLogin }) {
  const [username, setUsername] = useState("emilys");
  const [password, setPassword] = useState("emilyspass");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  async function submit(e) {
    e.preventDefault(); setLoading(true); setError("");
    try {
      const response = await fetch(`${API}/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password, expiresInMins: 60 }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Login failed. Check your details.");
      const role = data.id === 1 ? "admin" : "user";
      onLogin({ ...data, role });
      navigate(role === "admin" ? "/admin" : "/");
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }
  return <Container className="login-page"><div className="login-card"><span className="eyebrow">WELCOME BACK</span><h1>Good to see<br/><em>you again.</em></h1><p>Sign in to pick up where you left off.</p>
    {error && <Alert variant="danger">{error}</Alert>}
    <Form onSubmit={submit}><Form.Group className="mb-3"><Form.Label>Username</Form.Label><Form.Control value={username} onChange={e => setUsername(e.target.value)} required /></Form.Group><Form.Group className="mb-4"><Form.Label>Password</Form.Label><Form.Control type="password" value={password} onChange={e => setPassword(e.target.value)} required /></Form.Group><Button type="submit" className="dark-btn w-100" disabled={loading}>{loading ? <Spinner size="sm"/> : "Sign in"}</Button></Form>
    <div className="demo-hint"><strong>Demo admin account</strong><br/>Username: emilys<br/>Password: emilyspass<br/><small>Demo mapping: DummyJSON user ID 1 is given the Admin view.</small></div>
  </div></Container>;
}

function AdminDashboard() {
  const [tab, setTab] = useState("products");
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [carts, setCarts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ title: "", price: "", category: "beauty", description: "" });
  const [notice, setNotice] = useState("");
  useEffect(() => {
    Promise.all([fetch(`${API}/products?limit=100`).then(r=>r.json()), fetch(`${API}/users?limit=100`).then(r=>r.json()), fetch(`${API}/carts?limit=100`).then(r=>r.json())])
      .then(([p,u,c]) => { setProducts(p.products || []); setUsers(u.users || []); setCarts(c.carts || []); })
      .finally(() => setLoading(false));
  }, []);
  function openAdd() { setEditing(null); setForm({title:"",price:"",category:"beauty",description:""}); setModal(true); }
  function openEdit(p) { setEditing(p); setForm({title:p.title,price:p.price,category:p.category,description:p.description || ""}); setModal(true); }
  async function saveProduct(e) {
    e.preventDefault();
    const payload = {...form, price:Number(form.price)};
    const url = editing ? `${API}/products/${editing.id}` : `${API}/products/add`;
    const response = await fetch(url, {method: editing ? "PUT" : "POST", headers: {"Content-Type":"application/json"}, body:JSON.stringify(payload)});
    const result = await response.json();
    if (editing) setProducts(old => old.map(p => p.id === editing.id ? {...p,...payload} : p));
    else setProducts(old => [{...result,...payload,id:result.id || Date.now(),thumbnail:"https://dummyjson.com/image/400x300?text=New+Product"},...old]);
    setModal(false); setNotice(editing ? "Product updated in the demo interface." : "Product added to the demo interface.");
  }
  async function deleteProduct(p) {
    if (!window.confirm(`Delete "${p.title}"?`)) return;
    await fetch(`${API}/products/${p.id}`, {method:"DELETE"});
    setProducts(old => old.filter(x => x.id !== p.id));
    setNotice("Product removed from the demo interface.");
  }
  if (loading) return <div className="loading-state"><Spinner animation="border"/></div>;
  return <Container className="admin-page">
    <div className="admin-heading"><div><span className="eyebrow">STORE CONTROL</span><h1>Admin dashboard<span className="brand-dot">.</span></h1><p>Everything in your store, in one place.</p></div><Badge bg="dark" className="admin-badge">ADMIN</Badge></div>
    <Row className="g-3 mb-4"><Col sm={4}><div className="stat-card"><span>Products</span><strong>{products.length}</strong><i className="bi bi-box-seam"></i></div></Col><Col sm={4}><div className="stat-card"><span>Users</span><strong>{users.length}</strong><i className="bi bi-people"></i></div></Col><Col sm={4}><div className="stat-card"><span>Carts</span><strong>{carts.length}</strong><i className="bi bi-bag"></i></div></Col></Row>
    <div className="admin-tabs">{["products","users","carts"].map(t=><button key={t} className={tab===t?"active":""} onClick={()=>setTab(t)}>{t[0].toUpperCase()+t.slice(1)}</button>)}</div>
    {notice && <Alert variant="success" dismissible onClose={()=>setNotice("")}>{notice}</Alert>}
    {tab === "products" && <><div className="table-heading"><h3>Products</h3><Button className="dark-btn" onClick={openAdd}><i className="bi bi-plus-lg me-2"></i>Add product</Button></div><div className="table-responsive"><Table hover className="admin-table"><thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead><tbody>{products.map(p=><tr key={p.id}><td><div className="table-product"><img src={p.thumbnail} alt=""/><span>{p.title}</span></div></td><td>{p.category}</td><td>{money(p.price)}</td><td>{p.stock ?? "—"}</td><td><Button size="sm" variant="outline-dark" onClick={()=>openEdit(p)} className="me-1"><i className="bi bi-pencil"></i></Button><Button size="sm" variant="outline-danger" onClick={()=>deleteProduct(p)}><i className="bi bi-trash"></i></Button></td></tr>)}</tbody></Table></div></>}
    {tab === "users" && <><h3 className="mb-3">Users</h3><div className="table-responsive"><Table hover className="admin-table"><thead><tr><th>Name</th><th>Email</th><th>Username</th><th>Role</th></tr></thead><tbody>{users.map(u=><tr key={u.id}><td>{u.firstName} {u.lastName}</td><td>{u.email}</td><td>{u.username}</td><td><Badge bg={u.id===1?"dark":"secondary"}>{u.id===1?"Admin demo":"User"}</Badge></td></tr>)}</tbody></Table></div></>}
    {tab === "carts" && <><h3 className="mb-3">Carts</h3><div className="table-responsive"><Table hover className="admin-table"><thead><tr><th>Cart ID</th><th>User ID</th><th>Products</th><th>Total</th><th>Quantity</th></tr></thead><tbody>{carts.map(c=><tr key={c.id}><td>#{c.id}</td><td>{c.userId}</td><td>{c.totalProducts}</td><td>{money(c.total)}</td><td>{c.totalQuantity}</td></tr>)}</tbody></Table></div></>}
    <Modal show={modal} onHide={()=>setModal(false)} centered><Modal.Header closeButton><Modal.Title>{editing?"Edit product":"Add product"}</Modal.Title></Modal.Header><Form onSubmit={saveProduct}><Modal.Body><Form.Group className="mb-3"><Form.Label>Title</Form.Label><Form.Control required value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></Form.Group><Form.Group className="mb-3"><Form.Label>Price</Form.Label><Form.Control type="number" min="0" step="0.01" required value={form.price} onChange={e=>setForm({...form,price:e.target.value})}/></Form.Group><Form.Group className="mb-3"><Form.Label>Category</Form.Label><Form.Control required value={form.category} onChange={e=>setForm({...form,category:e.target.value})}/></Form.Group><Form.Group><Form.Label>Description</Form.Label><Form.Control as="textarea" rows={3} value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></Form.Group></Modal.Body><Modal.Footer><Button variant="outline-secondary" onClick={()=>setModal(false)}>Cancel</Button><Button type="submit" className="dark-btn">Save product</Button></Modal.Footer></Form></Modal>
  </Container>;
}

function AccessDenied() { return <Container className="content-page text-center"><h1>Admin access only</h1><p>Please sign in with the demo admin account to open the dashboard.</p><Button as={Link} to="/login" className="dark-btn">Go to sign in</Button></Container>; }
function Footer() { return <footer className="site-footer"><Container><div className="footer-inner"><Link to="/" className="brand">shopwave<span className="brand-dot">.</span></Link><span>Good finds. Good feeling.</span><span>© 2026 ShopWave demo store</span></div></Container></footer>; }

export default App;