(function () {
  'use strict'

  var KEYS = {
    session: 'h5_demo_session',
    menu: 'h5_demo_menu',
    orders: 'h5_demo_orders',
    likes: 'h5_demo_likes',
    favorites: 'h5_demo_favorites',
    feedbacks: 'h5_demo_feedbacks',
    cart: 'h5_demo_cart'
  }

  var STATUS_META = {
    pending: { text: '待制作', cls: 'pending' },
    preparing: { text: '制作中', cls: 'preparing' },
    completed: { text: '已完成', cls: 'completed' },
    cancelled: { text: '已取消', cls: 'cancelled' }
  }

  var USERS = [
    { id: 'admin_001', account: 'admin', password: 'admin123', name: '餐厅管理员', role: 'admin' },
    { id: 'user_001', account: 'user', password: '123456', name: '美食顾客', role: 'user' }
  ]

  var DEFAULT_MENU = [
    { id: 'dish_001', name: '宫保鸡丁', category: '热菜', stock: 30, sales: 126, likes: 24, icon: '🍗', description: '鸡肉嫩滑，花生香脆', available: true },
    { id: 'dish_002', name: '麻婆豆腐', category: '热菜', stock: 25, sales: 98, likes: 18, icon: '🥘', description: '麻辣鲜香，下饭首选', available: true },
    { id: 'dish_003', name: '红烧肉', category: '热菜', stock: 18, sales: 87, likes: 32, icon: '🥩', description: '肥而不腻，入口即化', available: true },
    { id: 'dish_004', name: '水煮鱼', category: '热菜', stock: 12, sales: 64, likes: 21, icon: '🐟', description: '鲜嫩鱼片，香辣过瘾', available: true },
    { id: 'dish_005', name: '凉拌黄瓜', category: '凉菜', stock: 40, sales: 152, likes: 29, icon: '🥒', description: '清爽开胃，蒜香十足', available: true },
    { id: 'dish_006', name: '香米饭', category: '主食', stock: 100, sales: 320, likes: 46, icon: '🍚', description: '东北大米，软糯香甜', available: true },
    { id: 'dish_007', name: '杨枝甘露', category: '饮品', stock: 35, sales: 76, likes: 27, icon: '🥤', description: '芒果西柚，清甜爽口', available: true },
    { id: 'dish_008', name: '酸梅汤', category: '饮品', stock: 50, sales: 110, likes: 35, icon: '🧃', description: '古法熬制，解腻消暑', available: true }
  ]

  var app = document.getElementById('app')
  var toastEl = document.getElementById('toast')
  var toastTimer = null

  var ui = {
    loginMode: 'user',
    loginAccount: '',
    loginPassword: '',
    activeCategory: '热菜',
    keyword: '',
    orderFilter: 'all',
    adminTab: 'dashboard',
    adminOrderFilter: 'all',
    showCart: false,
    showFavorites: false,
    feedbackDishId: '',
    feedbackText: '',
    successOrder: null,
    menuForm: null,
    cart: read(KEYS.cart, {}) || {}
  }

  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key)
      return raw === null ? fallback : JSON.parse(raw)
    } catch (error) {
      return fallback
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch (error) {
      toast('本地存储写入失败')
    }
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value))
  }

  function esc(value) {
    var map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
    return String(value === null || value === undefined ? '' : value).replace(/[&<>"']/g, function (ch) {
      return map[ch]
    })
  }

  function pad(num) {
    return num < 10 ? '0' + num : String(num)
  }

  function fmtDate(timestamp) {
    var date = new Date(timestamp)
    return pad(date.getMonth() + 1) + '/' + pad(date.getDate()) + ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes())
  }

  function makeId(prefix) {
    return prefix + String(Date.now()).slice(-8) + String(Math.floor(Math.random() * 90) + 10)
  }

  function buildSeedOrders() {
    var now = Date.now()
    var groups = [
      { id: 'MO20260601001', tableNo: 'A08', status: 'pending', customer: 'user', minutes: 3, picks: [{ id: 'dish_001', quantity: 1 }, { id: 'dish_006', quantity: 2 }] },
      { id: 'MO20260601002', tableNo: 'B02', status: 'preparing', customer: 'user', minutes: 16, picks: [{ id: 'dish_004', quantity: 1 }, { id: 'dish_005', quantity: 1 }] },
      { id: 'MO20260601003', tableNo: 'A03', status: 'completed', customer: 'user', minutes: 52, picks: [{ id: 'dish_003', quantity: 1 }, { id: 'dish_007', quantity: 2 }] }
    ]

    return groups.map(function (group) {
      var items = group.picks.map(function (pick) {
        var dish = DEFAULT_MENU.find(function (item) { return item.id === pick.id })
        return { id: dish.id, name: dish.name, icon: dish.icon, quantity: pick.quantity }
      })
      return {
        id: group.id,
        tableNo: group.tableNo,
        status: group.status,
        customer: group.customer,
        items: items,
        createdAt: now - group.minutes * 60 * 1000
      }
    })
  }

  function buildSeedFeedbacks() {
    var now = Date.now()
    return [
      { id: 'FB20260601001', dishId: 'dish_001', dishName: '宫保鸡丁', dishIcon: '🍗', account: 'user', userName: '美食顾客', content: '花生很香，口感也不错，喜欢这个！', createdAt: now - 28 * 60 * 1000 },
      { id: 'FB20260601002', dishId: 'dish_007', dishName: '杨枝甘露', dishIcon: '🥤', account: 'user', userName: '美食顾客', content: '甜度刚刚好，体验很舒服。', createdAt: now - 11 * 60 * 1000 }
    ]
  }

  function ensureSeed() {
    if (!Array.isArray(read(KEYS.menu, null))) write(KEYS.menu, clone(DEFAULT_MENU))
    if (!Array.isArray(read(KEYS.orders, null))) write(KEYS.orders, buildSeedOrders())
    if (!Array.isArray(read(KEYS.feedbacks, null))) write(KEYS.feedbacks, buildSeedFeedbacks())
    if (!read(KEYS.likes, null)) write(KEYS.likes, {})
    if (!read(KEYS.favorites, null)) write(KEYS.favorites, {})
  }

  function rawMenu() {
    ensureSeed()
    return read(KEYS.menu, []) || []
  }

  function saveMenu(menu) {
    write(KEYS.menu, menu)
  }

  function decorateOrder(order) {
    var meta = STATUS_META[order.status] || STATUS_META.pending
    var itemCount = (order.items || []).reduce(function (sum, item) {
      return sum + Number(item.quantity || 0)
    }, 0)
    return Object.assign({}, order, {
      statusText: meta.text,
      statusClass: meta.cls,
      itemCount: itemCount,
      createdText: fmtDate(order.createdAt),
      itemsText: (order.items || []).map(function (item) {
        return item.name + ' ×' + item.quantity
      }).join('、')
    })
  }

  function getOrders(account, isAdmin) {
    ensureSeed()
    var list = (read(KEYS.orders, []) || []).map(decorateOrder).sort(function (a, b) {
      return b.createdAt - a.createdAt
    })
    if (isAdmin) return list
    return list.filter(function (order) { return order.customer === account })
  }

  function getFeedbacks() {
    ensureSeed()
    return (read(KEYS.feedbacks, []) || []).map(function (item) {
      return Object.assign({}, item, { createdText: fmtDate(item.createdAt) })
    }).sort(function (a, b) { return b.createdAt - a.createdAt })
  }

  function getMenu(account) {
    var liked = read(KEYS.likes, {})[account] || []
    var favorite = read(KEYS.favorites, {})[account] || []
    var feedbacks = getFeedbacks()

    return rawMenu().map(function (dish) {
      return Object.assign({}, dish, {
        liked: liked.indexOf(dish.id) !== -1,
        favorite: favorite.indexOf(dish.id) !== -1,
        feedbackCount: feedbacks.filter(function (item) { return item.dishId === dish.id }).length,
        soldOut: !dish.available || Number(dish.stock) <= 0
      })
    })
  }

  function toggleLike(dishId, account) {
    var map = read(KEYS.likes, {}) || {}
    var list = (map[account] || []).slice()
    var index = list.indexOf(dishId)
    var liked = index === -1
    var menu = rawMenu()
    var dish = menu.find(function (item) { return item.id === dishId })
    if (!dish) return { ok: false, message: '菜品不存在' }

    if (liked) list.push(dishId)
    else list.splice(index, 1)
    map[account] = list
    dish.likes = Math.max(0, Number(dish.likes || 0) + (liked ? 1 : -1))
    write(KEYS.likes, map)
    saveMenu(menu)
    return { ok: true, liked: liked }
  }

  function toggleFavorite(dishId, account) {
    var map = read(KEYS.favorites, {}) || {}
    var list = (map[account] || []).slice()
    var index = list.indexOf(dishId)
    var favorite = index === -1

    if (favorite) list.push(dishId)
    else list.splice(index, 1)
    map[account] = list
    write(KEYS.favorites, map)
    return { ok: true, favorite: favorite }
  }

  function favoriteDishes(account) {
    var ids = read(KEYS.favorites, {})[account] || []
    return getMenu(account).filter(function (dish) { return ids.indexOf(dish.id) !== -1 })
  }

  function addOrder(items, tableNo, account) {
    var menu = rawMenu()
    var snapshot = []

    for (var i = 0; i < items.length; i += 1) {
      var source = items[i]
      var dish = menu.find(function (item) { return item.id === source.id })
      var quantity = Number(source.quantity) || 0
      if (!dish || quantity <= 0) return { ok: false, message: '菜品信息有误' }
      if (!dish.available) return { ok: false, message: dish.name + ' 暂不可选' }
      if (Number(dish.stock) < quantity) return { ok: false, message: dish.name + ' 库存不足' }

      dish.stock = Number(dish.stock) - quantity
      dish.sales = Number(dish.sales || 0) + quantity
      snapshot.push({ id: dish.id, name: dish.name, icon: dish.icon, quantity: quantity })
    }

    var order = decorateOrder({
      id: makeId('MO'),
      tableNo: String(tableNo || 'A01').trim() || 'A01',
      status: 'pending',
      customer: account,
      items: snapshot,
      createdAt: Date.now()
    })

    var orders = read(KEYS.orders, []) || []
    orders.unshift(order)
    write(KEYS.orders, orders)
    saveMenu(menu)
    return { ok: true, order: order }
  }

  function cancelOrder(id, account, isAdmin) {
    var orders = read(KEYS.orders, []) || []
    var target = orders.find(function (order) { return order.id === id })
    if (!target) return { ok: false, message: '点单不存在' }
    if (!isAdmin && target.customer !== account) return { ok: false, message: '只能取消自己的点单' }
    var allowed = isAdmin ? ['pending', 'preparing'] : ['pending']
    if (allowed.indexOf(target.status) === -1) return { ok: false, message: '当前点单无法取消' }

    var menu = rawMenu()
    target.items.forEach(function (item) {
      var dish = menu.find(function (dishItem) { return dishItem.id === item.id })
      if (!dish) return
      dish.stock = Number(dish.stock || 0) + Number(item.quantity || 0)
      dish.sales = Math.max(0, Number(dish.sales || 0) - Number(item.quantity || 0))
    })

    target.status = 'cancelled'
    target.updatedAt = Date.now()
    write(KEYS.orders, orders)
    saveMenu(menu)
    return { ok: true, order: decorateOrder(target) }
  }

  function updateOrderStatus(id, status) {
    if (!STATUS_META[status]) return false
    var orders = read(KEYS.orders, []) || []
    var target = orders.find(function (order) { return order.id === id })
    if (!target) return false
    target.status = status
    target.updatedAt = Date.now()
    write(KEYS.orders, orders)
    return true
  }

  function addFeedback(dishId, content, account, name) {
    var text = String(content || '').trim()
    if (!text) return { ok: false, message: '请输入点评内容' }
    if (text.length > 100) return { ok: false, message: '点评请控制在 100 字以内' }
    var dish = rawMenu().find(function (item) { return item.id === dishId })
    if (!dish) return { ok: false, message: '菜品不存在' }

    var feedback = {
      id: makeId('FB'),
      dishId: dish.id,
      dishName: dish.name,
      dishIcon: dish.icon,
      account: account,
      userName: name,
      content: text,
      createdAt: Date.now()
    }
    var feedbacks = read(KEYS.feedbacks, []) || []
    feedbacks.unshift(feedback)
    write(KEYS.feedbacks, feedbacks)
    return { ok: true, feedback: feedback }
  }

  function deleteFeedback(id) {
    var feedbacks = read(KEYS.feedbacks, []) || []
    var remains = feedbacks.filter(function (item) { return item.id !== id })
    if (remains.length === feedbacks.length) return false
    write(KEYS.feedbacks, remains)
    return true
  }

  function stats() {
    var allOrders = read(KEYS.orders, []) || []
    var today = new Date().toDateString()
    var todayOrders = allOrders.filter(function (order) {
      return new Date(order.createdAt).toDateString() === today
    })
    var menu = rawMenu()
    return {
      todayOrders: todayOrders.length,
      totalOrders: allOrders.length,
      pending: allOrders.filter(function (order) { return order.status === 'pending' }).length,
      feedbackCount: getFeedbacks().length,
      totalLikes: menu.reduce(function (sum, dish) { return sum + Number(dish.likes || 0) }, 0)
    }
  }

  function session() {
    return read(KEYS.session, null)
  }

  function login(account, password, allowedRole) {
    var inputAccount = String(account || '').trim()
    var inputPassword = String(password || '')
    if (!inputAccount || !inputPassword) return { ok: false, message: '请输入账号和密码' }
    var matched = USERS.find(function (user) {
      return user.account === inputAccount && user.password === inputPassword
    })
    if (!matched) return { ok: false, message: '账号或密码不正确' }
    if (allowedRole && matched.role !== allowedRole) return { ok: false, message: '该账号无权访问此页面' }

    var user = { id: matched.id, account: matched.account, name: matched.name, role: matched.role }
    write(KEYS.session, user)
    return { ok: true, user: user }
  }

  function quickLogin(role) {
    var matched = USERS.find(function (user) { return user.role === role })
    if (!matched) return { ok: false, message: '演示账号不存在' }
    return login(matched.account, matched.password)
  }

  function logout() {
    localStorage.removeItem(KEYS.session)
    ui.showCart = false
    ui.showFavorites = false
    ui.cart = {}
    write(KEYS.cart, ui.cart)
  }

  function currentRoute() {
    return (location.hash || '#/login').replace(/^#\/?/, '').split('?')[0]
  }

  function navigate(route) {
    var target = '#/' + route
    if (location.hash === target) render()
    else location.hash = target
  }

  function toast(message) {
    toastEl.textContent = message
    toastEl.classList.add('show')
    clearTimeout(toastTimer)
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('show')
    }, 1800)
  }

  function profileBlock(user, chips, isAdmin) {
    return '' +
      '<div class="userbar card">' +
        '<div class="user-main">' +
          '<div class="user-avatar ' + (isAdmin ? 'admin' : '') + '">' + (isAdmin ? '管' : '客') + '</div>' +
          '<div class="user-info">' +
            '<div class="user-name">' + esc(user.name) + '</div>' +
            '<div class="user-meta">' + esc(user.account) + ' · ' + (isAdmin ? '管理员' : '体验玩家') + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="user-actions">' + chips + '</div>' +
      '</div>'
  }

  function bottomNav(active, user) {
    var items = [
      { key: 'home', label: '首页', icon: '⌂' },
      { key: 'menu', label: '菜单', icon: '🍽️' },
      { key: 'orders', label: '点单', icon: '📋' }
    ]
    if (user.role === 'admin') items.push({ key: 'admin', label: '管理', icon: '⚙️' })

    return '<nav class="bottom-nav">' + items.map(function (item) {
      return '<button class="nav-item ' + (active === item.key ? 'active' : '') + '" data-action="nav" data-route="' + item.key + '">' +
        '<span class="nav-icon">' + item.icon + '</span><span>' + item.label + '</span></button>'
    }).join('') + '</nav>'
  }

  function statusTag(order) {
    return '<span class="status-tag ' + esc(order.statusClass) + '">' + esc(order.statusText) + '</span>'
  }

  function hero() {
    return '' +
      '<div class="hero-card">' +
        '<span class="hero-tag">体验版</span>' +
        '<div class="hero-title">好好吃饭，认真生活</div>' +
        '<div class="hero-desc">点赞 · 点评 · 喜欢栏 · 不涉及支付与售卖</div>' +
        '<div class="hero-deco">🍜</div>' +
      '</div>'
  }

  function renderLogin(user) {
    var isAdmin = ui.loginMode === 'admin'
    return '' +
      '<div class="page login-page">' +
        '<div class="brand-area">' +
          '<div class="brand-mark">味</div>' +
          '<div class="brand-title">点单体验室</div>' +
          '<div class="brand-subtitle">不涉及支付与售卖，纯体验玩法</div>' +
        '</div>' +
        (user ? '' +
          '<div class="card" style="padding:16px;margin-bottom:16px">' +
            '<div class="user-main"><div class="user-avatar ' + (user.role === 'admin' ? 'admin' : '') + '">' + (user.role === 'admin' ? '管' : '客') + '</div>' +
            '<div class="user-info"><div class="user-name">当前已登录：' + esc(user.name) + '</div>' +
            '<div class="user-meta">' + esc(user.account) + ' · ' + (user.role === 'admin' ? '管理员' : '顾客') + '</div></div></div>' +
            '<button class="btn-primary" style="width:100%;margin-top:14px" data-action="nav" data-route="' + (user.role === 'admin' ? 'admin' : 'home') + '">进入体验</button>' +
          '</div>' : '') +
        '<div class="card login-card">' +
          '<div class="login-tabs">' +
            '<button class="login-tab ' + (isAdmin ? '' : 'active') + '" data-action="login-tab" data-mode="user">顾客登录</button>' +
            '<button class="login-tab ' + (isAdmin ? 'active' : '') + '" data-action="login-tab" data-mode="admin">管理员入口</button>' +
          '</div>' +
          '<div class="form-item"><div class="form-label">账号</div>' +
            '<input class="form-input" data-input="login-account" placeholder="' + (isAdmin ? 'admin' : 'user') + '" value="' + esc(ui.loginAccount) + '" /></div>' +
          '<div class="form-item"><div class="form-label">密码</div>' +
            '<input class="form-input" type="password" data-input="login-password" placeholder="' + (isAdmin ? 'admin123' : '123456') + '" value="' + esc(ui.loginPassword) + '" /></div>' +
          '<button class="btn-primary" data-action="login">登录体验</button>' +
          '<button class="btn-ghost" data-action="quick-login" data-role="' + (isAdmin ? 'admin' : 'user') + '">一键体验' + (isAdmin ? '管理员' : '顾客') + '账号</button>' +
          '<div class="demo-tip">' +
            (isAdmin ? '管理员账号：admin<br />管理员密码：admin123' : '顾客账号：user<br />顾客密码：123456') +
          '</div>' +
        '</div>' +
        '<div class="permission-note"><strong>权限说明：</strong>顾客可以使用菜单、点单、点赞、点评和喜欢栏；管理员还可以查看反馈和管理菜单。</div>' +
      '</div>'
  }

  function renderHome(user) {
    var isAdmin = user.role === 'admin'
    var chips = (isAdmin ? '<button class="action-chip" data-action="nav" data-route="admin">⚙️ 管理</button>' : '') +
      '<button class="action-chip logout" data-action="logout">↪ 退出</button>'

    return '' +
      '<div class="page">' +
        profileBlock(user, chips, isAdmin) +
        hero() +
        '<div class="section-heading"><div class="section-title">快捷入口</div><div class="section-count">选择想体验的功能</div></div>' +
        '<div class="entry-grid">' +
          '<button class="entry-card card" data-action="nav" data-route="menu">' +
            '<div class="entry-icon menu">🍽️</div>' +
            '<div class="entry-title">菜单列表</div>' +
            '<div class="entry-desc">浏览菜品、点赞点评、加入喜欢栏，默认展示热菜</div>' +
            '<div class="entry-more">进入 ›</div>' +
          '</button>' +
          '<button class="entry-card card" data-action="nav" data-route="orders">' +
            '<div class="entry-icon orders">📋</div>' +
            '<div class="entry-title">' + (isAdmin ? '点单记录' : '我的点单') + '</div>' +
            '<div class="entry-desc">查看点单状态、详情和取消点单</div>' +
            '<div class="entry-more">进入 ›</div>' +
          '</button>' +
        '</div>' +
      '</div>' +
      bottomNav('home', user)
  }

  function dishCard(dish) {
    var stepper = dish.quantity > 0
      ? '<div class="stepper">' +
          '<button class="stepper-btn minus" data-action="minus" data-id="' + esc(dish.id) + '">−</button>' +
          '<span class="stepper-count">' + dish.quantity + '</span>' +
          '<button class="stepper-btn plus" data-action="add" data-id="' + esc(dish.id) + '">+</button>' +
        '</div>'
      : (dish.soldOut
          ? '<div class="add-btn disabled">不可选</div>'
          : '<button class="add-btn" data-action="add" data-id="' + esc(dish.id) + '">+</button>')

    return '' +
      '<div class="dish-card">' +
        '<div class="dish-icon-wrap"><span class="dish-icon">' + esc(dish.icon) + '</span>' +
          (dish.soldOut ? '<span class="sold-out">已选完</span>' : '') +
        '</div>' +
        '<div class="dish-name">' + esc(dish.name) + '</div>' +
        '<div class="dish-desc">' + esc(dish.description) + '</div>' +
        '<div class="dish-meta"><span>已选 ' + dish.quantity + ' 份</span>' +
          (dish.feedbackCount ? '<button class="dish-feedback" data-action="feedback-view" data-id="' + esc(dish.id) + '">' + dish.feedbackCount + ' 条点评</button>' : '<span></span>') +
        '</div>' +
        '<div class="dish-tools">' +
          '<button class="tool-btn ' + (dish.liked ? 'active' : '') + '" data-action="like" data-id="' + esc(dish.id) + '">👍 ' + Number(dish.likes || 0) + '</button>' +
          '<button class="tool-btn ' + (dish.favorite ? 'active' : '') + '" data-action="favorite" data-id="' + esc(dish.id) + '">' + (dish.favorite ? '❤️ 已喜欢' : '🤍 喜欢') + '</button>' +
          '<button class="tool-btn" data-action="feedback-open" data-id="' + esc(dish.id) + '">💬 点评</button>' +
        '</div>' +
        stepper +
      '</div>'
  }

  function cartCount() {
    return Object.keys(ui.cart).reduce(function (sum, id) {
      return sum + Number(ui.cart[id] || 0)
    }, 0)
  }

  function renderMenuOverlays(user, menu) {
    var html = ''

    if (ui.showFavorites) {
      var favorites = favoriteDishes(user.account)
      html += '<div class="overlay" data-action="close-overlay">' +
        '<div class="sheet">' +
          '<div class="sheet-header"><div class="sheet-title">我的喜欢栏</div><button class="close-btn" data-action="close-overlay">×</button></div>' +
          '<div class="drawer-items">' +
            (favorites.length ? favorites.map(function (dish) {
              return '<div class="drawer-row">' +
                '<div class="drawer-icon">' + esc(dish.icon) + '</div>' +
                '<div class="drawer-main"><div class="drawer-name">' + esc(dish.name) + '</div>' +
                '<div class="drawer-desc">👍 ' + Number(dish.likes || 0) + ' · ' + dish.feedbackCount + ' 条点评</div></div>' +
                '<button class="mini-btn" data-action="favorite-remove" data-id="' + esc(dish.id) + '">移除</button>' +
                '<button class="mini-btn primary" data-action="add" data-id="' + esc(dish.id) + '">加入</button>' +
              '</div>'
            }).join('') : '<div class="empty-card"><div class="empty-icon">🤍</div>还没有喜欢的菜品</div>') +
          '</div>' +
          '<div class="drawer-footer"><div class="drawer-total">共 <strong>' + favorites.length + '</strong> 道</div>' +
            '<button class="btn-primary" data-action="close-overlay">完成</button></div>' +
        '</div>' +
      '</div>'
    }

    if (ui.showCart) {
      var cartItems = menu.filter(function (dish) { return ui.cart[dish.id] > 0 })
      html += '<div class="overlay" data-action="close-overlay">' +
        '<div class="sheet">' +
          '<div class="sheet-header"><div class="sheet-title">已选菜品</div><button class="close-btn" data-action="close-overlay">×</button></div>' +
          '<div class="table-row"><span>桌号</span><input data-input="table-no" value="' + esc(ui.tableNo || 'A08') + '" placeholder="请输入桌号" /></div>' +
          '<div class="drawer-items">' +
            (cartItems.length ? cartItems.map(function (dish) {
              return '<div class="drawer-row">' +
                '<div class="drawer-icon">' + esc(dish.icon) + '</div>' +
                '<div class="drawer-main"><div class="drawer-name">' + esc(dish.name) + '</div>' +
                '<div class="drawer-desc">' + ui.cart[dish.id] + ' 份</div></div>' +
                '<div class="stepper" style="width:118px;margin-top:0">' +
                  '<button class="stepper-btn minus" data-action="minus" data-id="' + esc(dish.id) + '">−</button>' +
                  '<span class="stepper-count">' + ui.cart[dish.id] + '</span>' +
                  '<button class="stepper-btn plus" data-action="add" data-id="' + esc(dish.id) + '">+</button>' +
                '</div>' +
              '</div>'
            }).join('') : '<div class="empty-card"><div class="empty-icon">🛒</div>还没有选择菜品</div>') +
          '</div>' +
          '<div class="drawer-footer"><div class="drawer-total">共 <strong>' + cartCount() + '</strong> 件</div>' +
            '<button class="btn-primary" data-action="submit-order">提交点单</button></div>' +
        '</div>' +
      '</div>'
    }

    if (ui.feedbackDishId) {
      var dish = menu.find(function (item) { return item.id === ui.feedbackDishId })
      html += '<div class="overlay center" data-action="close-overlay">' +
        '<div class="modal">' +
          '<div class="modal-header"><div class="modal-title">' + (dish ? esc(dish.icon) + ' 点评 ' + esc(dish.name) : '菜品点评') + '</div>' +
            '<button class="close-btn" data-action="feedback-close">×</button></div>' +
          '<textarea class="feedback-input" data-input="feedback-text" maxlength="100" placeholder="说说你对这道菜的感受吧…">' + esc(ui.feedbackText) + '</textarea>' +
          '<div class="feedback-count" id="feedback-count">' + ui.feedbackText.length + '/100</div>' +
          '<div class="modal-buttons"><button class="btn-ghost" data-action="feedback-close">取消</button>' +
            '<button class="btn-primary" data-action="feedback-submit">提交点评</button></div>' +
        '</div>' +
      '</div>'
    }

    if (ui.successOrder) {
      html += '<div class="overlay center" data-action="close-overlay">' +
        '<div class="modal success-panel">' +
          '<div class="success-icon">✓</div>' +
          '<div class="modal-title">点单已记录</div>' +
          '<p>点单号 ' + esc(ui.successOrder.id) + '</p>' +
          '<p>' + esc(ui.successOrder.tableNo) + ' 桌 · 共 ' + ui.successOrder.itemCount + ' 件</p>' +
          '<button class="btn-primary" data-action="close-success">继续体验</button>' +
        '</div>' +
      '</div>'
    }

    return html
  }

  function renderMenu(user) {
    var isAdmin = user.role === 'admin'
    var chips = '<button class="action-chip" data-action="nav" data-route="home">⌂ 首页</button>' +
      '<button class="action-chip primary" data-action="toggle-favorites">♡ 喜欢 <span class="chip-count">' + (read(KEYS.favorites, {})[user.account] || []).length + '</span></button>' +
      (isAdmin ? '<button class="action-chip" data-action="nav" data-route="admin">⚙️ 管理</button>' : '') +
      '<button class="action-chip logout" data-action="logout">↪ 退出</button>'
    var fullMenu = getMenu(user.account)
    var keyword = ui.keyword.trim().toLowerCase()
    var filtered = fullMenu.filter(function (dish) {
      var matchCategory = dish.category === ui.activeCategory
      var matchKeyword = !keyword || String(dish.name).toLowerCase().indexOf(keyword) !== -1 || String(dish.description || '').toLowerCase().indexOf(keyword) !== -1
      return matchCategory && matchKeyword
    }).map(function (dish) {
      return Object.assign({}, dish, { quantity: ui.cart[dish.id] || 0 })
    })

    var count = cartCount()
    return '' +
      '<div class="page menu-page">' +
        profileBlock(user, chips, isAdmin) +
        hero() +
        '<div class="filter-scroll">' + ['热菜', '凉菜', '主食', '饮品'].map(function (category) {
          return '<button class="filter-chip ' + (ui.activeCategory === category ? 'active' : '') + '" data-action="category" data-category="' + category + '">' + category + '</button>'
        }).join('') + '</div>' +
        '<div class="search-box"><span>🔍</span><input data-input="menu-search" placeholder="搜索菜品名称或口味" value="' + esc(ui.keyword) + '" /></div>' +
        '<div class="section-heading"><div class="section-title">菜单列表</div><div class="section-count">共 ' + filtered.length + ' 道</div></div>' +
        (filtered.length ? '<div class="dish-grid">' + filtered.map(dishCard).join('') + '</div>'
          : '<div class="card empty-card"><div class="empty-icon">🍽️</div>没有找到相关菜品</div>') +
      '</div>' +
      '<div class="cart-bar">' +
        '<button class="cart-icon" data-action="toggle-cart">🛒' + (count ? '<span class="cart-badge">' + count + '</span>' : '') + '</button>' +
        '<button class="cart-info" style="text-align:left" data-action="toggle-cart"><div class="cart-count">已选 ' + count + ' 件</div><div class="cart-hint">' + (count ? '点击查看已选菜品' : '请选择喜欢的菜品') + '</div></button>' +
        '<button class="cart-submit ' + (count ? '' : 'disabled') + '" data-action="submit-order">生成点单</button>' +
      '</div>' +
      bottomNav('menu', user) +
      renderMenuOverlays(user, fullMenu)
  }

  function orderCard(order, user, showAdminActions) {
    var canCancel = order.status === 'pending' || (showAdminActions && order.status === 'preparing')
    return '' +
      '<div class="order-card card">' +
        '<div class="order-head"><div class="order-id">' + esc(order.id) + '</div>' + statusTag(order) + '</div>' +
        '<div class="order-meta">' + esc(order.tableNo) + ' 桌 · ' + esc(order.createdText) + ' · ' + esc(order.customer) + '</div>' +
        '<div class="order-items">' + order.items.map(function (item) {
          return '<span class="order-item">' + esc(item.name) + ' ×' + item.quantity + '</span>'
        }).join('') + '</div>' +
        '<div class="order-footer"><div class="order-count">共 ' + order.itemCount + ' 件</div>' +
          '<div class="order-buttons">' +
            (canCancel ? '<button class="mini-btn danger" data-action="cancel-order" data-id="' + esc(order.id) + '">取消点单</button>' : '') +
            (showAdminActions && order.status === 'pending' ? '<button class="mini-btn primary" data-action="order-status" data-id="' + esc(order.id) + '" data-status="preparing">开始制作</button>' : '') +
            (showAdminActions && order.status === 'preparing' ? '<button class="mini-btn primary" data-action="order-status" data-id="' + esc(order.id) + '" data-status="completed">标记完成</button>' : '') +
            '<button class="mini-btn" data-action="view-order" data-id="' + esc(order.id) + '">查看详情</button>' +
          '</div>' +
        '</div>' +
      '</div>'
  }

  function renderOrders(user) {
    var isAdmin = user.role === 'admin'
    var chips = '<button class="action-chip" data-action="nav" data-route="home">⌂ 首页</button>' +
      '<button class="action-chip logout" data-action="logout">↪ 退出</button>'
    var all = getOrders(user.account, isAdmin)
    var s = stats()
    var filtered = ui.orderFilter === 'all' ? all : all.filter(function (order) { return order.status === ui.orderFilter })
    var filters = [
      { value: 'pending', label: '待制作' },
      { value: 'preparing', label: '制作中' },
      { value: 'completed', label: '已完成' },
      { value: 'cancelled', label: '已取消' }
    ]

    return '' +
      '<div class="page">' +
        profileBlock(user, chips, isAdmin) +
        '<div class="summary-card card"><div class="summary-item"><div class="summary-value">' + all.length + '</div><div class="summary-label">累计点单</div></div>' +
          '<div class="summary-divider"></div><div class="summary-item"><div class="summary-value">' + all.filter(function (order) { return order.status === 'pending' }).length + '</div><div class="summary-label">待制作</div></div></div>' +
        '<div class="filter-scroll">' + filters.map(function (item) {
          return '<button class="filter-chip ' + (ui.orderFilter === item.value ? 'active' : '') + '" data-action="order-filter" data-value="' + item.value + '">' + item.label + '</button>'
        }).join('') + '</div>' +
        '<div class="section-heading"><div class="section-title">点单记录</div><div class="section-count">共 ' + filtered.length + ' 条</div></div>' +
        (filtered.length ? '<div class="order-list">' + filtered.map(function (order) { return orderCard(order, user, isAdmin) }).join('') + '</div>'
          : '<div class="card empty-card"><div class="empty-icon">📋</div>当前筛选下没有点单记录</div>') +
      '</div>' +
      bottomNav('orders', user)
  }

  function renderMenuForm() {
    if (!ui.menuForm) return ''
    var form = ui.menuForm
    return '<div class="overlay center" data-action="close-overlay">' +
      '<div class="modal">' +
        '<div class="modal-header"><div class="modal-title">' + (form.id ? '编辑菜品' : '新增菜品') + '</div>' +
          '<button class="close-btn" data-action="menu-form-close">×</button></div>' +
        '<div class="form-grid">' +
          '<div class="form-field full"><label>菜品名称</label><input data-input="form-field" data-field="name" value="' + esc(form.name) + '" placeholder="例如：宫保鸡丁" /></div>' +
          '<div class="form-field"><label>分类</label><input data-input="form-field" data-field="category" value="' + esc(form.category) + '" placeholder="热菜" /></div>' +
          '<div class="form-field"><label>图标</label><input data-input="form-field" data-field="icon" value="' + esc(form.icon) + '" placeholder="🍽️" /></div>' +
          '<div class="form-field"><label>库存</label><input data-input="form-field" data-field="stock" type="number" value="' + esc(form.stock) + '" placeholder="0" /></div>' +
          '<div class="form-field full"><label>描述</label><input data-input="form-field" data-field="description" value="' + esc(form.description) + '" placeholder="简单介绍菜品口味" /></div>' +
          '<div class="form-field full"><label>是否可选</label><div class="toggle-wrap"><button class="toggle ' + (form.available ? 'on' : '') + '" data-action="menu-form-toggle"></button><span>' + (form.available ? '可选' : '暂停') + '</span></div></div>' +
        '</div>' +
        '<div class="modal-buttons"><button class="btn-ghost" data-action="menu-form-close">取消</button>' +
          '<button class="btn-primary" data-action="menu-save">保存</button></div>' +
      '</div>' +
    '</div>'
  }

  function renderAdmin(user) {
    var chips = '<button class="action-chip primary" data-action="nav" data-route="home">🍽️ 去点单</button>' +
      '<button class="action-chip logout" data-action="logout">↪ 退出</button>'
    var s = stats()
    var tabs = [
      { key: 'dashboard', label: '概览' },
      { key: 'orders', label: '点单' },
      { key: 'feedback', label: '反馈 ' + s.feedbackCount },
      { key: 'menu', label: '菜单' }
    ]
    var content = ''

    if (ui.adminTab === 'dashboard') {
      var recent = getOrders(user.account, true).slice(0, 4)
      content = '<div class="stats-grid">' +
        '<div class="stat-card card"><div class="stat-label">今日点单</div><div class="stat-value">' + s.todayOrders + '</div></div>' +
        '<div class="stat-card card"><div class="stat-label">累计点单</div><div class="stat-value">' + s.totalOrders + '</div></div>' +
        '<div class="stat-card card"><div class="stat-label">待制作</div><div class="stat-value">' + s.pending + '</div></div>' +
        '<div class="stat-card card"><div class="stat-label">点评反馈</div><div class="stat-value">' + s.feedbackCount + '</div></div>' +
        '</div>' +
        '<div class="quick-card card"><div class="quick-title">快捷操作</div><div class="quick-desc">菜品累计获赞 ' + s.totalLikes + ' 次</div>' +
          '<div class="quick-actions"><button class="primary" data-action="admin-tab" data-tab="orders">查看点单</button>' +
          '<button data-action="admin-tab" data-tab="feedback">查看反馈</button>' +
          '<button data-action="admin-tab" data-tab="menu">管理菜单</button></div></div>' +
        '<div class="section-heading"><div class="section-title">最近点单</div><div class="section-count">仅显示最近 4 条</div></div>' +
        (recent.length ? '<div class="order-list">' + recent.map(function (order) { return orderCard(order, user, true) }).join('') + '</div>'
          : '<div class="card empty-card"><div class="empty-icon">📋</div>暂无点单</div>')
    } else if (ui.adminTab === 'orders') {
      var allOrders = getOrders(user.account, true)
      var orderFilters = [
        { value: 'pending', label: '待制作' },
        { value: 'preparing', label: '制作中' },
        { value: 'completed', label: '已完成' },
        { value: 'cancelled', label: '已取消' }
      ]
      var filteredOrders = ui.adminOrderFilter === 'all' ? allOrders : allOrders.filter(function (order) { return order.status === ui.adminOrderFilter })
      content = '<div class="filter-scroll">' + orderFilters.map(function (item) {
        return '<button class="filter-chip ' + (ui.adminOrderFilter === item.value ? 'active' : '') + '" data-action="admin-order-filter" data-value="' + item.value + '">' + item.label + '</button>'
      }).join('') + '</div>' +
        '<div class="section-heading"><div class="section-title">点单管理</div><div class="section-count">共 ' + filteredOrders.length + ' 条</div></div>' +
        (filteredOrders.length ? '<div class="order-list">' + filteredOrders.map(function (order) { return orderCard(order, user, true) }).join('') + '</div>'
          : '<div class="card empty-card"><div class="empty-icon">📋</div>当前筛选下没有点单</div>')
    } else if (ui.adminTab === 'feedback') {
      var feedbackList = getFeedbacks()
      content = '<div class="section-heading"><div class="section-title">顾客点评</div><div class="section-count">共 ' + feedbackList.length + ' 条</div></div>' +
        (feedbackList.length ? '<div class="order-list">' + feedbackList.map(function (item) {
          return '<div class="feedback-card card"><div class="feedback-top"><div class="feedback-dish">' + esc(item.dishIcon) + ' ' + esc(item.dishName) + '</div>' +
            '<div class="feedback-time">' + esc(item.createdText) + '</div></div>' +
            '<div class="feedback-content">' + esc(item.content) + '</div>' +
            '<div class="feedback-footer"><div class="feedback-user">' + esc(item.userName) + ' · ' + esc(item.account) + '</div>' +
            '<button class="mini-btn danger" data-action="delete-feedback" data-id="' + esc(item.id) + '">删除</button></div></div>'
        }).join('') + '</div>' : '<div class="card empty-card"><div class="empty-icon">💬</div>暂时还没有顾客点评</div>')
    } else {
      var menu = getMenu(user.account)
      content = '<div class="menu-toolbar"><div class="section-title" style="margin:0">菜品列表</div>' +
        '<button class="btn-primary" data-action="menu-add">+ 新增菜品</button></div>' +
        (menu.length ? '<div class="menu-list">' + menu.map(function (dish) {
          return '<div class="menu-row card">' +
            '<div class="menu-icon">' + esc(dish.icon) + '</div>' +
            '<div class="menu-main"><div class="menu-name">' + esc(dish.name) + '</div>' +
            '<div class="menu-meta">' + esc(dish.category) + ' · 库存 ' + dish.stock + ' · 已选 ' + dish.sales + ' 次</div>' +
            '<div class="menu-desc">👍 ' + Number(dish.likes || 0) + ' 赞 · ' + esc(dish.description) + '</div></div>' +
            '<div class="menu-actions"><button class="toggle ' + (dish.available ? 'on' : '') + '" data-action="menu-toggle" data-id="' + esc(dish.id) + '" aria-label="切换可选状态"></button>' +
            '<div class="menu-buttons"><button class="mini-btn" data-action="menu-edit" data-id="' + esc(dish.id) + '">编辑</button>' +
            '<button class="mini-btn danger" data-action="menu-delete" data-id="' + esc(dish.id) + '">删除</button></div></div>' +
          '</div>'
        }).join('') + '</div>' : '<div class="card empty-card"><div class="empty-icon">🍽️</div>菜单为空，请新增菜品</div>') +
        '<button class="reset-btn" data-action="reset-menu">恢复默认演示菜单</button>'
    }

    return '' +
      '<div class="page">' +
        profileBlock(user, chips, true) +
        '<div class="admin-tabs">' + tabs.map(function (tab) {
          return '<button class="admin-tab ' + (ui.adminTab === tab.key ? 'active' : '') + '" data-action="admin-tab" data-tab="' + tab.key + '">' + tab.label + '</button>'
        }).join('') + '</div>' +
        content +
      '</div>' +
      bottomNav('admin', user) +
      renderMenuForm()
  }

  function render() {
    ensureSeed()
    var route = currentRoute()
    var user = session()

    if (route === 'login') {
      app.innerHTML = renderLogin(user)
      return
    }

    if (!user) {
      navigate('login')
      return
    }

    if (route === 'admin' && user.role !== 'admin') {
      toast('当前账号无权访问管理页')
      navigate('home')
      return
    }

    if (route === 'home') app.innerHTML = renderHome(user)
    else if (route === 'menu') app.innerHTML = renderMenu(user)
    else if (route === 'orders') app.innerHTML = renderOrders(user)
    else if (route === 'admin') app.innerHTML = renderAdmin(user)
    else navigate(user.role === 'admin' ? 'admin' : 'home')
  }

  var actions = {
    'login-tab': function (dataset) {
      ui.loginMode = dataset.mode
      render()
    },

    login: function () {
      var accountInput = document.querySelector('[data-input="login-account"]')
      var passwordInput = document.querySelector('[data-input="login-password"]')
      var result = login(accountInput ? accountInput.value : '', passwordInput ? passwordInput.value : '', ui.loginMode === 'admin' ? 'admin' : null)
      if (!result.ok) {
        toast(result.message)
        return
      }
      toast('登录成功')
      navigate(result.user.role === 'admin' ? 'admin' : 'home')
    },

    'quick-login': function (dataset) {
      var result = quickLogin(dataset.role)
      if (!result.ok) {
        toast(result.message)
        return
      }
      toast('已进入体验')
      navigate(result.user.role === 'admin' ? 'admin' : 'home')
    },

    nav: function (dataset) {
      navigate(dataset.route)
    },

    logout: function () {
      logout()
      toast('已退出登录')
      navigate('login')
    },

    category: function (dataset) {
      ui.activeCategory = dataset.category
      ui.keyword = ''
      render()
    },

    add: function (dataset) {
      var dish = rawMenu().find(function (item) { return item.id === dataset.id })
      if (!dish) return
      if (!dish.available) {
        toast(dish.name + ' 暂不可选')
        return
      }
      var current = Number(ui.cart[dataset.id] || 0)
      if (current >= Number(dish.stock)) {
        toast('库存不足')
        return
      }
      ui.cart[dataset.id] = current + 1
      write(KEYS.cart, ui.cart)
      render()
    },

    minus: function (dataset) {
      var current = Number(ui.cart[dataset.id] || 0)
      if (!current) return
      if (current === 1) delete ui.cart[dataset.id]
      else ui.cart[dataset.id] = current - 1
      write(KEYS.cart, ui.cart)
      render()
    },

    like: function (dataset) {
      var result = toggleLike(dataset.id, session().account)
      if (!result.ok) {
        toast(result.message)
        return
      }
      toast(result.liked ? '点赞成功' : '已取消点赞')
      render()
    },

    favorite: function (dataset) {
      var result = toggleFavorite(dataset.id, session().account)
      if (!result.ok) {
        toast(result.message)
        return
      }
      toast(result.favorite ? '已加入喜欢栏' : '已从喜欢栏移除')
      render()
    },

    'favorite-remove': function (dataset) {
      var result = toggleFavorite(dataset.id, session().account)
      toast(result.favorite ? '已加入喜欢栏' : '已从喜欢栏移除')
      render()
    },

    'toggle-favorites': function () {
      ui.showFavorites = !ui.showFavorites
      render()
    },

    'toggle-cart': function () {
      ui.showCart = !ui.showCart
      render()
    },

    'close-overlay': function (dataset, el, event) {
      if (el !== event.target) return
      ui.showCart = false
      ui.showFavorites = false
      ui.feedbackDishId = ''
      render()
    },

    'feedback-open': function (dataset) {
      ui.feedbackDishId = dataset.id
      ui.feedbackText = ''
      render()
    },

    'feedback-close': function () {
      ui.feedbackDishId = ''
      ui.feedbackText = ''
      render()
    },

    'feedback-submit': function () {
      var result = addFeedback(ui.feedbackDishId, ui.feedbackText, session().account, session().name)
      if (!result.ok) {
        toast(result.message)
        return
      }
      ui.feedbackDishId = ''
      ui.feedbackText = ''
      toast('点评已提交')
      render()
    },

    'feedback-view': function (dataset) {
      var list = getFeedbacks().filter(function (item) { return item.dishId === dataset.id })
      if (!list.length) {
        toast('还没有点评')
        return
      }
      var lines = list.slice(0, 6).map(function (item) { return item.userName + '：' + item.content })
      if (list.length > 6) lines.push('仅显示最近 6 条')
      window.alert(lines.join('\n\n'))
    },

    'submit-order': function () {
      var items = Object.keys(ui.cart).map(function (id) {
        return { id: id, quantity: Number(ui.cart[id]) }
      })
      if (!items.length) {
        toast('请先选择菜品')
        return
      }
      var tableInput = document.querySelector('[data-input="table-no"]')
      var tableNo = tableInput && tableInput.value ? tableInput.value : 'A08'
      var result = addOrder(items, tableNo, session().account)
      if (!result.ok) {
        toast(result.message)
        return
      }
      ui.cart = {}
      ui.showCart = false
      ui.successOrder = result.order
      write(KEYS.cart, ui.cart)
      render()
    },

    'close-success': function () {
      ui.successOrder = null
      render()
    },

    'order-filter': function (dataset) {
      ui.orderFilter = dataset.value
      render()
    },

    'view-order': function (dataset) {
      var order = getOrders(session().account, session().role === 'admin').find(function (item) { return item.id === dataset.id })
      if (!order) return
      window.alert('点单 ' + order.id + '\n' + order.tableNo + ' 桌\n' + order.statusText + '\n' + order.itemsText + '\n共 ' + order.itemCount + ' 件')
    },

    'cancel-order': function (dataset) {
      if (!window.confirm('确定取消这条点单吗？取消后菜品数量会恢复。')) return
      var user = session()
      var result = cancelOrder(dataset.id, user.account, user.role === 'admin')
      if (!result.ok) {
        toast(result.message)
        return
      }
      toast('已取消点单')
      render()
    },

    'admin-tab': function (dataset) {
      ui.adminTab = dataset.tab
      render()
    },

    'admin-order-filter': function (dataset) {
      ui.adminOrderFilter = dataset.value
      render()
    },

    'order-status': function (dataset) {
      if (!updateOrderStatus(dataset.id, dataset.status)) {
        toast('更新失败')
        return
      }
      toast('点单状态已更新')
      render()
    },

    'delete-feedback': function (dataset) {
      if (!window.confirm('确定删除这条点评吗？')) return
      if (!deleteFeedback(dataset.id)) {
        toast('删除失败')
        return
      }
      toast('已删除')
      render()
    },

    'menu-add': function () {
      ui.menuForm = { id: '', name: '', category: '热菜', stock: '30', icon: '🍽️', description: '', available: true }
      render()
    },

    'menu-edit': function (dataset) {
      var dish = rawMenu().find(function (item) { return item.id === dataset.id })
      if (!dish) return
      ui.menuForm = Object.assign({}, dish, { stock: String(dish.stock) })
      render()
    },

    'menu-delete': function (dataset) {
      var dish = rawMenu().find(function (item) { return item.id === dataset.id })
      if (!dish || !window.confirm('确定删除「' + dish.name + '」吗？')) return
      saveMenu(rawMenu().filter(function (item) { return item.id !== dataset.id }))
      toast('已删除')
      render()
    },

    'menu-toggle': function (dataset) {
      var menu = rawMenu()
      var dish = menu.find(function (item) { return item.id === dataset.id })
      if (!dish) return
      dish.available = !dish.available
      saveMenu(menu)
      render()
    },

    'menu-form-close': function () {
      ui.menuForm = null
      render()
    },

    'menu-form-toggle': function () {
      ui.menuForm.available = !ui.menuForm.available
      render()
    },

    'menu-save': function () {
      var form = ui.menuForm
      var name = String(form.name || '').trim()
      var stock = Number(form.stock)
      if (!name) {
        toast('请输入菜品名称')
        return
      }
      if (!Number.isInteger(stock) || stock < 0) {
        toast('库存需为非负整数')
        return
      }

      var payload = {
        name: name,
        category: String(form.category || '其他').trim() || '其他',
        stock: stock,
        likes: Number(form.likes || 0),
        icon: String(form.icon || '🍽️').trim() || '🍽️',
        description: String(form.description || '').trim(),
        available: Boolean(form.available)
      }
      var menu = rawMenu()
      if (form.id) {
        var index = menu.findIndex(function (item) { return item.id === form.id })
        if (index !== -1) menu[index] = Object.assign({}, menu[index], payload)
      } else {
        menu.unshift(Object.assign({ id: makeId('dish') }, payload))
      }
      saveMenu(menu)
      ui.menuForm = null
      toast('保存成功')
      render()
    },

    'reset-menu': function () {
      if (!window.confirm('将恢复默认演示菜单，确定继续吗？')) return
      saveMenu(clone(DEFAULT_MENU))
      toast('已恢复默认菜单')
      render()
    }
  }

  var inputs = {
    'login-account': function (value) { ui.loginAccount = value },
    'login-password': function (value) { ui.loginPassword = value },
    'menu-search': function (value) {
      ui.keyword = value
      render()
      var input = document.querySelector('[data-input="menu-search"]')
      if (input) {
        input.focus()
        input.setSelectionRange(input.value.length, input.value.length)
      }
    },
    'table-no': function (value) { ui.tableNo = value },
    'feedback-text': function (value) {
      ui.feedbackText = value
      var counter = document.getElementById('feedback-count')
      if (counter) counter.textContent = value.length + '/100'
    },
    'form-field': function (value, el) {
      if (!ui.menuForm) return
      ui.menuForm[el.dataset.field] = value
    }
  }

  document.addEventListener('click', function (event) {
    var el = event.target.closest('[data-action]')
    if (!el) return
    var action = el.dataset.action
    if (actions[action]) actions[action](el.dataset, el, event)
  })

  document.addEventListener('input', function (event) {
    var el = event.target
    var key = el.dataset ? el.dataset.input : ''
    if (key && inputs[key]) inputs[key](el.value, el)
  })

  window.addEventListener('hashchange', render)

  ensureSeed()
  if (!location.hash) location.hash = session() ? '#/home' : '#/login'
  render()
})()
