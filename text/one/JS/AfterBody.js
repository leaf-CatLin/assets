const footer = document.getElementById('footer')
const body = document.getElementById('body')
const WindowsCardWithCenterSreen = document.getElementById('WindowsCardWithCenterSreen')
const WindowsCardWithCenterSreenText = document.getElementById('WindowsCardWithCenterSreenText')

let timeControlEnabled = true
let currentTheme = 'day'
let timeCheckInterval = null

function sanitizeUsernameHtml(name) {
    const div = document.createElement('div');
    div.textContent = name;
    let escaped = div.innerHTML;
    escaped = escaped.replace(/&lt;p(\s+[^>]*)?&gt;/gi, (match, attrs) => {
        if (attrs) {
            const safeAttrs = attrs.replace(/&quot;/g, '"').replace(/&#39;/g, "'");
            return `<p${safeAttrs}>`;
        }
        return '<p>';
    });
    escaped = escaped.replace(/&lt;\/p&gt;/gi, '</p>');
    return escaped;
}

function getUserPrefixBadge(userId) {
    if (!userId) return '';
    const prefix = userId.substring(0, 2).toUpperCase();
    const rest = userId.substring(2);
    const isSpecial = prefix === 'HG' && /^0+$/.test(rest);
    let bgColor = null;
    if (isSpecial) {
        bgColor = '#6366f1';
    } else if (prefix === 'HG') {
        bgColor = '#3b82f6';
    } else if (prefix === 'YJ') {
        bgColor = '#f59e0b';
    }
    if (!bgColor) return '';
    return `<span class="prefix-badge-inline" style="display:inline-flex;align-items:center;margin-left:4px;"><svg width="16" height="16" viewBox="0 0 22 22" xmlns="http://www.w3.org/2000/svg"><circle cx="11" cy="11" r="11" fill="${bgColor}"/><path d="M11 15L6 7H8L11 11L14 7H16L11 15Z" fill="white"/></svg></span>`;
}



function getCookie(name) {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop().split(';').shift();
    return undefined;
}

let UserId = getCookie("user_id")

function loadGetHtml() {
    let baseUrl = window.location.href;
    if (baseUrl.endsWith('/')) {
        baseUrl = baseUrl.slice(0, -1);
    }
    if (baseUrl.endsWith('/#')) {
        baseUrl = baseUrl.slice(0, -2);
    }
    const queryIndex = baseUrl.indexOf('?');
    let targetUrl;
    if (queryIndex !== -1) {
        const path = baseUrl.substring(0, queryIndex);
        const query = baseUrl.substring(queryIndex);
        targetUrl = path + '/GET' + query;
    } else {
        targetUrl = baseUrl + '/GET';
    }
    return fetch(targetUrl)
        .then(res => res.text())
        .then(html => {
            const uiContainer = document.getElementById('ui');
            if (!uiContainer) return;
            uiContainer.innerHTML = '';
            const temp = document.createElement('div');
            temp.innerHTML = html;

            const headerInUi = temp.querySelector('#header');
            if (headerInUi) headerInUi.remove();
            const footerInUi = temp.querySelector('#footer');
            if (footerInUi) footerInUi.remove();
            const uiInUi = temp.querySelector('#ui');
            if (uiInUi) uiInUi.remove();
            const scriptsInUi = temp.querySelectorAll('script');
            scriptsInUi.forEach(s => s.remove());

            const arr = Array.from(temp.childNodes);
            arr.forEach(node => {
                uiContainer.appendChild(node);
            });
        })
        .catch(err => {
            console.error('加载GET页面失败：', err);
        });
}

function loadUserInfo() {
    return fetch('/api/user/info', { credentials: 'same-origin' })
        .then(res => res.json())
        .then(data => {
            if (data.success && data.user) {
                const user = data.user;
                document.getElementById('user-avatar').innerHTML = `<img alt="UserAvaterDOM" src="${user.avatar}">`;
                document.getElementById('user-name').innerHTML = sanitizeUsernameHtml(user.name);
                document.getElementById('UserInfo').href = `/users/${user.id}`;
                UserId = user.id;
            } else {
                document.getElementById('user-avatar').innerHTML = '<i class="fa fa-user"></i>';
                document.getElementById('user-name').textContent = '登录';
                document.getElementById('UserInfo').href = '/login';
                UserId = undefined;
            }
        })
        .catch(() => {
            document.getElementById('user-avatar').innerHTML = '<i class="fa fa-user"></i>';
            document.getElementById('user-name').textContent = '登录';
            document.getElementById('UserInfo').href = '/login';
        });
}

function handleLogout() {
    if (!confirm('确定要退出登录吗？')) return;
    fetch('/api/logout', { method: 'POST', credentials: 'same-origin' })
        .then(() => {
            UserId = undefined;
            document.getElementById('user-avatar').innerHTML = '<i class="fa fa-user"></i>';
            document.getElementById('user-name').textContent = '登录';
            document.getElementById('UserInfo').href = '/login';
            if (window.location.pathname !== '/') {
                window.location.href = '/';
            } else {
                if (typeof loadHomePosts === 'function') {
                    loadHomePosts();
                }
            }
        })
        .catch(() => {
            UserId = undefined;
            document.getElementById('user-avatar').innerHTML = '<i class="fa fa-user"></i>';
            document.getElementById('user-name').textContent = '登录';
            document.getElementById('UserInfo').href = '/login';
            if (window.location.pathname !== '/') {
                window.location.href = '/';
            }
        });
}


function GetHours(){
    return new Date().getHours()
}

function DayorNight(){
    let hours = GetHours()
    if (hours >=6 && hours < 18 ) {
        return 1
    }else {
        return 0
    }
}

function applyTheme(theme) {
    if (theme === 'day') {
        if (body) {
            body.classList.remove('night-mode');
        }
        currentTheme = 'day';
    } else {
        if (body) {
            body.classList.add('night-mode');
        }
        currentTheme = 'night';
    }
}

function DayorNightToTurnWithHead(DOM){
    let DayNight = DayorNight()
    if (DayNight === 1) {
        applyTheme('day');
    }
    else {
        applyTheme('night');
    }
}

function setTheme(theme) {
    if (theme === 'day' || theme === 'night') {
        applyTheme(theme);
        console.log('[主题切换] 已切换到' + (theme === 'day' ? '亮色' : '暗色') + '模式');
    } else {
        console.warn('[主题切换] 参数错误：请传入 "day" 或 "night"');
    }
}

function toggleTheme() {
    if (currentTheme === 'day') {
        setTheme('night');
    } else {
        setTheme('day');
    }
    return currentTheme;
}

function setTimeControl(enabled) {
    timeControlEnabled = !!enabled;
    if (timeControlEnabled) {
        console.log('[时间控制] 已开启：将根据时间自动切换日夜间模式');
        startTimeCheck();
        DayorNightToTurnWithHead(body);
    } else {
        console.log('[时间控制] 已关闭：日夜间模式将保持当前状态');
        stopTimeCheck();
    }
    return timeControlEnabled;
}

function getTimeControlStatus() {
    return timeControlEnabled;
}

function checkTimeAndUpdate() {
    if (!timeControlEnabled) return;
    const dayNight = DayorNight();
    const expectedTheme = dayNight === 1 ? 'day' : 'night';
    if (expectedTheme !== currentTheme) {
        applyTheme(expectedTheme);
    }
}

function startTimeCheck() {
    if (timeCheckInterval) return;
    timeCheckInterval = setInterval(checkTimeAndUpdate, 60000);
}

function stopTimeCheck() {
    if (timeCheckInterval) {
        clearInterval(timeCheckInterval);
        timeCheckInterval = null;
    }
}

window.Theme = {
    setTheme: setTheme,
    toggleTheme: toggleTheme,
    setTimeControl: setTimeControl,
    getTimeControlStatus: getTimeControlStatus,
    getCurrentTheme: function() { return currentTheme; }
};

console.log('%c妖精论坛主题系统', 'color: #579491; font-size: 16px; font-weight: bold;');
console.log('%c可用命令:', 'color: #6A8C89; font-weight: bold;');
console.log('  Theme.setTheme("day")   - 切换到亮色模式');
console.log('  Theme.setTheme("night") - 切换到暗色模式');
console.log('  Theme.toggleTheme()     - 切换日夜间模式');
console.log('  Theme.setTimeControl(true/false) - 开启/关闭时间自动控制');
console.log('  Theme.getTimeControlStatus()    - 获取时间控制状态');
console.log('  Theme.getCurrentTheme()         - 获取当前主题');

DayorNightToTurnWithHead(body)
startTimeCheck();


function initSettingMenu() {
    const settingBtn = document.getElementById('settingBtn');
    const settingDropdown = document.getElementById('settingDropdown');
    const settingItems = document.querySelectorAll('.setting-dropdown-item');

    if (!settingBtn || !settingDropdown) return;

    function updateActiveState() {
        settingItems.forEach(item => {
            item.classList.remove('active');
        });

        if (!timeControlEnabled) {
            if (currentTheme === 'day') {
                const dayItem = document.querySelector('.setting-dropdown-item[data-value="day"]');
                if (dayItem) dayItem.classList.add('active');
            } else {
                const nightItem = document.querySelector('.setting-dropdown-item[data-value="night"]');
                if (nightItem) nightItem.classList.add('active');
            }
        } else {
            const defaultItem = document.querySelector('.setting-dropdown-item[data-value="default"]');
            if (defaultItem) defaultItem.classList.add('active');
        }
    }

    updateActiveState();

    settingBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        const settingItem = settingBtn.closest('.header-setting');
        if (settingItem) {
            settingItem.classList.toggle('active');
        }
    });

    document.addEventListener('click', function(e) {
        const settingItem = settingBtn.closest('.header-setting');
        if (settingItem && !settingItem.contains(e.target)) {
            settingItem.classList.remove('active');
        }
    });

    function handleThemeChange(selected) {
        if (selected === 'day') {
            setTimeControl(false);
            setTheme('day');
        } else if (selected === 'night') {
            setTimeControl(false);
            setTheme('night');
        } else if (selected === 'default') {
            setTimeControl(true);
        }
        updateActiveState();
    }

    settingItems.forEach(item => {
        item.addEventListener('click', function() {
            const value = this.getAttribute('data-value');
            if (value) {
                handleThemeChange(value);
            }
        });
    });
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSettingMenu);
} else {
    initSettingMenu();
}


function UserInfoGet(UserId) {
    // 逻辑暂定

    let UserName = "11"
    let Useravter = "22"


    return [UserName,Useravter]
}
function SetUserInfoWithHeaderUserInfo(UserName, Useravater, UserID) {
    document.getElementById('user-avatar').innerHTML = `<img alt="UserAvaterDOM" src="${Useravater}">`
    document.getElementById('user-name').innerHTML = sanitizeUsernameHtml(UserName);
    document.getElementById('UserInfo').href = `/users/${UserID}`
}

function ShowOrhidenWindowsCardWithCenterSreen(A){
    if (A===0){
        WindowsCardWithCenterSreen.classList.remove('active');
    }else {
        WindowsCardWithCenterSreen.classList.add('active');

    }
}

document.addEventListener('click', function(e) {
    if (!WindowsCardWithCenterSreen) return;
    if (!WindowsCardWithCenterSreen.classList.contains('active')) return;

    const card = WindowsCardWithCenterSreen.querySelector('.windows-card');
    const closeBtn = WindowsCardWithCenterSreen.querySelector('.windows-card-close');

    if (card && closeBtn &&
        !card.contains(e.target) &&
        e.target !== closeBtn) {
        ShowOrhidenWindowsCardWithCenterSreen(0);
    }
}, true);

function UpdataWindowsCardWithCenterSreen(HTML){
    ShowOrhidenWindowsCardWithCenterSreen(1)
    WindowsCardWithCenterSreenText.innerHTML = HTML;
}

function Easter_Egg(){
    fetch("/Easter-Egg")
        .then(r => r.json())
        .then(data => {
            let Easter_Egg_ID = data["ID"]
            let Easter_Egg_Name = data["Name"]
            let Easter_Egg_Text = data["Text"]
            console.log(`Get The Easter Egg With ${Easter_Egg_ID}`)
            UpdataWindowsCardWithCenterSreen(`
<div style="text-align:center;padding:16px 0;">
    <div style="font-size:12px;letter-spacing:3px;color:var(--color-text-tertiary);margin-bottom:8px;">Easter Egg #${Easter_Egg_ID}</div>
    <div id="Easter-Egg-Name" style="font-size:22px;color:var(--color-text-secondary);letter-spacing:2px;margin-bottom:16px;">${Easter_Egg_Name}</div>
    <div style="width:40px;height:2px;background:linear-gradient(90deg,transparent,var(--color-primary),transparent);margin:0 auto 16px;"></div>
    <div id="Easter-Egg_Text" style="font-size:15px;line-height:1.8;color:var(--color-text-primary);">${Easter_Egg_Text}</div>
</div>
`)
        }
        )
}


function initAuthPage() {
    const tabs = document.querySelectorAll('.auth-tab');
    if (!tabs.length) return;

    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');

    tabs.forEach(tab => {
        tab.addEventListener('click', function() {
            tabs.forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            const tabName = this.getAttribute('data-tab');
            if (tabName === 'login') {
                loginForm.style.display = 'block';
                registerForm.style.display = 'none';
            } else {
                loginForm.style.display = 'none';
                registerForm.style.display = 'block';
            }
            clearAuthErrors();
        });
    });

    const loginBtn = document.querySelector('#loginForm .auth-btn.primary');
    if (loginBtn) {
        loginBtn.addEventListener('click', handleLogin);
    }

    const registerBtn = document.querySelector('#registerForm .auth-btn.primary');
    if (registerBtn) {
        registerBtn.addEventListener('click', handleRegister);
    }

    const loginPwd = document.getElementById('loginPassword');
    if (loginPwd) {
        loginPwd.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') handleLogin();
        });
    }

    const regPwd = document.getElementById('regConfirmPassword');
    if (regPwd) {
        regPwd.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') handleRegister();
        });
    }
}

function clearAuthErrors() {
    const loginError = document.getElementById('loginError');
    const registerError = document.getElementById('registerError');
    if (loginError) loginError.textContent = '';
    if (registerError) registerError.textContent = '';
}

function showAuthError(elementId, message) {
    const el = document.getElementById(elementId);
    if (el) el.textContent = message;
}

function handleLogin() {
    const name = document.getElementById('loginName').value.trim();
    const password = document.getElementById('loginPassword').value;
    const remember = document.getElementById('rememberMe').checked;

    if (!name) {
        showAuthError('loginError', '请输入用户名或邮箱');
        return;
    }
    if (!password) {
        showAuthError('loginError', '请输入密码');
        return;
    }

    fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name, password: password, remember: remember })
    })
    .then(res => res.json())
    .then(data => {
        if (data.success) {
            window.location.href = '/';
        } else {
            showAuthError('loginError', data.message || '登录失败');
        }
    })
    .catch(() => {
        showAuthError('loginError', '网络错误，请稍后再试');
    });
}

function handleRegister() {
    const name = document.getElementById('regName').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const password = document.getElementById('regPassword').value;
    const confirmPassword = document.getElementById('regConfirmPassword').value;

    if (name.length < 2 || name.length > 20) {
        showAuthError('registerError', '用户名需要2-20个字符');
        return;
    }
    if (!email || !email.includes('@')) {
        showAuthError('registerError', '请输入有效的邮箱');
        return;
    }
    if (password.length < 6) {
        showAuthError('registerError', '密码至少6位');
        return;
    }
    if (password !== confirmPassword) {
        showAuthError('registerError', '两次密码不一致');
        return;
    }

    fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name, email: email, password: password })
    })
    .then(res => res.json())
    .then(data => {
        if (data.success) {
            window.location.href = '/';
        } else {
            showAuthError('registerError', data.message || '注册失败');
        }
    })
    .catch(() => {
        showAuthError('registerError', '网络错误，请稍后再试');
    });
}

function initMouseLinuxPage() {
    const mdEl = document.getElementById('Markdown');
    const licenseEl = document.getElementById('LICENSE');
    if (!mdEl) return;

    const params = new URLSearchParams(window.location.search);
    let mdPath;
    if (params.has("l") && params.get("l") === 'EN') {
        mdPath = "//assets.crazying-dev.top/text/one/mouse/Liunx/README_en-US.md";
    } else {
        mdPath = "//assets.crazying-dev.top/text/one/mouse/Liunx/README.md";
    }

    mdEl.innerHTML = '<p style="text-align:center;color:var(--color-text-tertiary);">加载中...</p>';

    fetch(mdPath)
        .then(resp => {
            if (!resp.ok) throw new Error('HTTP ' + resp.status);
            return resp.text();
        })
        .then(mdText => {
            mdEl.innerHTML = marked.parse(mdText);
            addCopyButtons();
        })
        .catch(err => {
            mdEl.innerHTML = '<p style="color:red;text-align:center;">Markdown 加载失败: ' + err.message + '</p>';
            console.error('load Markdown error:', err);
        });

    if (licenseEl) {
        fetch("//assets.crazying-dev.top/text/one/mouse/Liunx/LICENSE")
            .then(d => d.text())
            .then(text => {
                licenseEl.innerText = text;
            })
            .catch(err => {
                licenseEl.innerText = 'LICENSE 加载失败';
                console.error('load LICENSE error:', err);
            });
    }
}

function initUserProfilePage() {
    const pageEl = document.querySelector('.user-profile-page');
    if (!pageEl) return;

    const pathParts = window.location.pathname.split('/');
    let userId = null;
    for (let i = 0; i < pathParts.length; i++) {
        if (pathParts[i] === 'users' && i + 1 < pathParts.length) {
            userId = pathParts[i + 1];
            break;
        }
    }
    if (!userId) return;

    loadUserProfileInfo(userId);
    loadUserProfilePosts(userId);
    initAgeDetailCard();
}

function initAgeDetailCard() {
    const nameEl = document.getElementById('user-profile-name');
    const genderEl = document.getElementById('user-profile-gender');
    const ageEl = document.getElementById('user-profile-age');
    if (!nameEl && !genderEl && !ageEl) return;
}

let __profileCurrentUser = null;
let __profileUserId = null;

function __setProfileUser(u, uid) {
    __profileCurrentUser = u;
    __profileUserId = uid;
}

function __isProfileOwner() {
    return __profileUserId && UserId && String(__profileUserId) === String(UserId);
}

function __profileGenderText(g) {
    return g === 1 || g === "1" ? '男' : g === 2 || g === "2" ? '女' : '保密';
}

function __profileGenderIcon(g) {
    return g === 1 || g === "1" ? 'fa-mars' : g === 2 || g === "2" ? 'fa-venus' : 'fa-user';
}

function __profileAgeDisplay(age) {
    if (!age) return '保密';
    const s = String(age).trim();
    // yyyymmdd 格式
    if (/^\d{8}$/.test(s)) {
        const y = parseInt(s.substring(0, 4), 10);
        const m = parseInt(s.substring(4, 6), 10) - 1;
        const d = parseInt(s.substring(6, 8), 10);
        const dt = new Date(y, m, d);
        if (!isNaN(dt.getTime())) {
            const now = new Date();
            let a = now.getFullYear() - dt.getFullYear();
            const md = now.getMonth() - dt.getMonth();
            if (md < 0 || (md === 0 && now.getDate() < dt.getDate())) a--;
            return a + ' 岁';
        }
    }
    // 兼容纯数字年龄
    const n = parseInt(s, 10);
    if (!isNaN(n)) return n + ' 岁';
    return '保密';
}

function __profileDetailStyles() {
    return `
        <style>
            .age-detail-row{display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid var(--color-border-divider,#e5e7eb);font-size:14px;}
            .age-detail-row:last-child{border-bottom:none;}
            .age-detail-row .label{color:var(--color-text-secondary,#6b7280);}
            .age-detail-row .value{color:var(--color-text-primary,#1f2937);font-weight:500;}
            .age-detail-edit-btn{margin-left:auto;padding:4px 12px;font-size:13px;background:var(--color-primary,#3b82f6);color:#fff;border:none;border-radius:6px;cursor:pointer;transition:opacity 0.2s;float:right;}
            .age-detail-edit-btn:hover{opacity:0.85;}
            .age-detail-edit-group{margin-bottom:16px;}
            .age-detail-edit-group label{display:block;margin-bottom:8px;color:var(--color-text-secondary,#6b7280);font-size:14px;}
            .age-detail-edit-group input[type="date"],.age-detail-edit-group input[type="text"],.age-detail-edit-group textarea{width:100%;padding:8px 12px;border:1px solid var(--color-border-divider,#e5e7eb);border-radius:6px;background:var(--color-bg-card,#fff);color:var(--color-text-primary,#1f2937);font-size:14px;box-sizing:border-box;font-family:inherit;resize:vertical;}
            .gender-options{display:flex;gap:8px;}
            .gender-opt{flex:1;padding:8px 12px;border:1px solid var(--color-border-divider,#e5e7eb);background:var(--color-bg-card,#fff);color:var(--color-text-secondary,#6b7280);border-radius:6px;cursor:pointer;font-size:14px;transition:all 0.2s;}
            .gender-opt:hover{border-color:var(--color-primary,#3b82f6);color:var(--color-primary,#3b82f6);}
            .gender-opt.active{background:var(--color-primary,#3b82f6);color:#fff;border-color:var(--color-primary,#3b82f6);}
            .age-detail-actions{display:flex;justify-content:flex-end;gap:10px;margin-top:20px;}
            .age-detail-cancel{padding:8px 20px;border-radius:6px;cursor:pointer;font-size:14px;border:none;background:var(--color-bg-item-hover,#f3f4f6);color:var(--color-text-secondary,#6b7280);transition:opacity 0.2s;}
            .age-detail-save{padding:8px 20px;border-radius:6px;cursor:pointer;font-size:14px;border:none;background:var(--color-primary,#3b82f6);color:#fff;transition:opacity 0.2s;}
            .age-detail-cancel:hover,.age-detail-save:hover{opacity:0.85;}
            .birthday-picker{display:flex;align-items:center;gap:6px;width:100%;}
            .birthday-picker .bp-arrow{width:32px;height:32px;border-radius:6px;border:1px solid var(--color-border-divider,#e5e7eb);background:var(--color-bg-card,#fff);color:var(--color-text-secondary,#6b7280);cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:14px;transition:all 0.15s;flex-shrink:0;}
            .birthday-picker .bp-arrow:hover{border-color:var(--color-primary,#3b82f6);color:var(--color-primary,#3b82f6);background:var(--color-bg-item-hover,rgba(59,130,246,0.08));}
            .birthday-picker .bp-arrow:active{transform:scale(0.92);}
            .birthday-picker .bp-year-wrap{position:relative;width:90px;height:36px;overflow:hidden;flex-shrink:0;}
            .birthday-picker .bp-year{width:100%;height:100%;text-align:center;border:1px solid var(--color-border-divider,#e5e7eb);border-radius:6px;background:var(--color-bg-card,#fff);color:var(--color-text-primary,#1f2937);font-size:14px;outline:none;-moz-appearance:textfield;appearance:textfield;}
            .birthday-picker .bp-year::-webkit-inner-spin-button,.birthday-picker .bp-year::-webkit-outer-spin-button{-webkit-appearance:none;margin:0;}
            .birthday-picker .bp-sep{color:var(--color-text-tertiary,#9ca3af);font-size:14px;flex-shrink:0;}
            .birthday-picker .bp-month,.birthday-picker .bp-day{width:56px;height:36px;text-align:center;border:1px solid var(--color-border-divider,#e5e7eb);border-radius:6px;background:var(--color-bg-card,#fff);color:var(--color-text-primary,#1f2937);font-size:14px;outline:none;-moz-appearance:textfield;appearance:textfield;}
            .birthday-picker .bp-month::-webkit-inner-spin-button,.birthday-picker .bp-month::-webkit-outer-spin-button,.birthday-picker .bp-day::-webkit-inner-spin-button,.birthday-picker .bp-day::-webkit-outer-spin-button{-webkit-appearance:none;margin:0;}
            .bp-year-anim{transition:transform 0.18s cubic-bezier(.4,0,.2,1),opacity 0.18s cubic-bezier(.4,0,.2,1);}
        </style>
    `;
}

function ShowUserProfileDetail() {
    if (!__profileCurrentUser) return;
    const u = __profileCurrentUser;
    const gender = __profileGenderText(u.gender);
    const ageStr = __profileAgeDisplay(u.age);
    const joined = u.created_at ? new Date(u.created_at).toLocaleDateString('zh-CN') : '-';
    const lastLogin = u.last_login ? new Date(u.last_login).toLocaleDateString('zh-CN') : '-';
    const editBtn = __isProfileOwner()
        ? `<button class="age-detail-edit-btn" id="detail-edit-btn" onclick="ShowUserProfileEdit()"><i class="fa fa-pencil"></i> 编辑</button>` : '';

    UpdataWindowsCardWithCenterSreen(`
        ${__profileDetailStyles()}
        <h3><i class="fa fa-id-card-o"></i> 个人详情${editBtn}</h3>
        <div class="age-detail-row"><span class="label">用户名</span><span class="value user-name-clickable Username">${sanitizeUsernameHtml(u.name || '')}</span></div>
        <div class="age-detail-row"><span class="label">年龄</span><span class="value">${ageStr}</span></div>
        <div class="age-detail-row"><span class="label">性别</span><span class="value">${gender}</span></div>
        <div class="age-detail-row"><span class="label">注册时间</span><span class="value">${joined}</span></div>
        <div class="age-detail-row"><span class="label">最后登录</span><span class="value">${lastLogin}</span></div>
    `);
}

function ClickUserProfileAge() {
    if (!__profileCurrentUser) return;
    ShowUserProfileDetail();
}

function ShowUserProfileEdit() {
    if (!__profileCurrentUser) return;
    const u = __profileCurrentUser;
    const g = u.gender;
    __editSelectedGender = null;
    const rawAge = u.age || '';
    let bpYear = new Date().getFullYear(), bpMonth = 1, bpDay = 1;
    const s = String(rawAge).trim();
    if (/^\d{8}$/.test(s)) {
        bpYear = parseInt(s.substring(0, 4), 10);
        bpMonth = parseInt(s.substring(4, 6), 10);
        bpDay = parseInt(s.substring(6, 8), 10);
    }
    UpdataWindowsCardWithCenterSreen(`
        ${__profileDetailStyles()}
        <h3><i class="fa fa-pencil"></i> 编辑信息</h3>
        <div class="age-detail-edit-group">
            <label>用户名</label>
            <input type="text" id="edit-username" value="${u.name || ''}" />
        </div>
        <div class="age-detail-edit-group">
            <label>简介</label>
            <textarea id="edit-intro" rows="3" placeholder="这个人很懒，什么都没留下~">${escapeHtml(u.intro || '')}</textarea>
        </div>
        <div class="age-detail-edit-group">
            <label>性别</label>
            <div class="gender-options" id="gender-options">
                <button class="gender-opt ${g == 1 ? 'active' : ''}" data-gender="1" onclick="__selectGenderEdit(1, this)"><i class="fa fa-mars"></i> 男</button>
                <button class="gender-opt ${g == 2 ? 'active' : ''}" data-gender="2" onclick="__selectGenderEdit(2, this)"><i class="fa fa-venus"></i> 女</button>
                <button class="gender-opt ${g != 1 && g != 2 ? 'active' : ''}" data-gender="0" onclick="__selectGenderEdit(0, this)"><i class="fa fa-user"></i> 保密</button>
            </div>
        </div>
        <div class="age-detail-edit-group">
            <label>出生日期</label>
            <div class="birthday-picker" id="birthday-picker">
                <button class="bp-arrow" onclick="__bpYearStep(-1)" title="上一年"><i class="fa fa-chevron-left"></i></button>
                <div class="bp-year-wrap">
                    <input type="number" class="bp-year bp-year-anim" id="bp-year" value="${bpYear}" />
                </div>
                <button class="bp-arrow" onclick="__bpYearStep(1)" title="下一年"><i class="fa fa-chevron-right"></i></button>
                <span class="bp-sep">-</span>
                <input type="number" class="bp-month" id="bp-month" value="${bpMonth}" min="1" max="12" />
                <span class="bp-sep">-</span>
                <input type="number" class="bp-day" id="bp-day" value="${bpDay}" min="1" max="31" />
            </div>
        </div>
        <div class="age-detail-actions">
            <button class="age-detail-cancel" onclick="ShowUserProfileDetail()">取消</button>
            <button class="age-detail-save" onclick="SaveUserProfileEdit()">保存</button>
        </div>
    `);
}

let __editSelectedGender = null;

function __selectGenderEdit(val, btn) {
    __editSelectedGender = val;
    document.querySelectorAll('.gender-opt').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
}

function __bpYearStep(delta) {
    const el = document.getElementById('bp-year');
    if (!el) return;
    const cur = parseInt(el.value, 10) || 0;
    const next = cur + delta;
    // 滚动动画
    el.classList.remove('bp-year-anim');
    const dir = delta > 0 ? -1 : 1;
    el.style.transform = `translateY(${dir * 12}px)`;
    el.style.opacity = '0';
    void el.offsetWidth; // 强制回流
    el.classList.add('bp-year-anim');
    el.value = next;
    el.style.transform = `translateY(${-dir * 12}px)`;
    requestAnimationFrame(() => {
        el.style.transform = '';
        el.style.opacity = '';
    });
}

function __bpGetDate() {
    const yEl = document.getElementById('bp-year');
    const mEl = document.getElementById('bp-month');
    const dEl = document.getElementById('bp-day');
    const y = yEl ? parseInt(yEl.value, 10) : 0;
    const m = mEl ? parseInt(mEl.value, 10) : 1;
    const d = dEl ? parseInt(dEl.value, 10) : 1;
    if (isNaN(y) || isNaN(m) || isNaN(d)) return '';
    return `${String(y).padStart(4, '0')}${String(m).padStart(2, '0')}${String(d).padStart(2, '0')}`;
}

function SaveUserProfileEdit() {
    const nameEl = document.getElementById('edit-username');
    const nameVal = nameEl ? nameEl.value.trim() : '';
    const introEl = document.getElementById('edit-intro');
    const introVal = introEl ? introEl.value.trim() : '';
    const bpDate = __bpGetDate();
    const hasGender = __editSelectedGender !== undefined && __editSelectedGender !== null;
    const hasAge = !!bpDate;
    const hasName = !!nameVal && nameVal !== (__profileCurrentUser ? __profileCurrentUser.name : '');
    const hasIntro = introVal !== (__profileCurrentUser ? (__profileCurrentUser.intro || '') : '');
    if (!hasGender && !hasAge && !hasName && !hasIntro) {
        alert('未修改任何内容');
        return;
    }
    const tasks = [];
    if (hasName) {
        tasks.push({ Name: nameVal });
    }
    if (hasIntro) {
        tasks.push({ intro: introVal });
    }
    if (hasGender) {
        tasks.push({ gender: parseInt(__editSelectedGender, 10) });
    }
    if (hasAge) {
        tasks.push({ age: bpDate });
    }
    const doNext = (idx) => {
        if (idx >= tasks.length) {
            if (__profileCurrentUser) {
                const namePageEl = document.getElementById('user-profile-name');
                const genderEl = document.getElementById('user-profile-gender');
                const ageEl = document.getElementById('user-profile-age');
                const introPageEl = document.getElementById('user-profile-intro');
                if (namePageEl) {
                    namePageEl.innerHTML = sanitizeUsernameHtml(__profileCurrentUser.name || '');
                }
                if (genderEl) {
                    genderEl.innerHTML = `<i class="fa ${__profileGenderIcon(__profileCurrentUser.gender)}"></i> ${__profileGenderText(__profileCurrentUser.gender)}`;
                }
                if (ageEl) {
                    ageEl.innerHTML = `<i class="fa fa-birthday-cake"></i> ${__profileAgeDisplay(__profileCurrentUser.age)}`;
                }
                if (introPageEl) {
                    introPageEl.innerHTML = __profileCurrentUser.intro ? __profileCurrentUser.intro : '这个人很懒，什么都没留下~';
                }
                const headerNameEl = document.getElementById('user-name');
                if (headerNameEl && hasName) {
                    headerNameEl.innerHTML = sanitizeUsernameHtml(__profileCurrentUser.name || '');
                }
                ShowUserProfileDetail();
            }
            return;
        }
        const Info = tasks[idx];
        fetch('/api/users/change', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ Info })
        })
        .then(r => r.json())
        .then(data => {
            if (data.success) {
                if (__profileCurrentUser) {
                    for (const k in Info) {
                        if (k === 'Name') __profileCurrentUser.name = Info[k];
                        else __profileCurrentUser[k.toLowerCase()] = Info[k];
                    }
                }
                doNext(idx + 1);
            } else {
                alert(data.message || '保存失败');
            }
        })
        .catch(() => alert('网络错误'));
    };
    doNext(0);
}

function loadUserProfileInfo(userId) {
    const nameEl = document.getElementById('user-profile-name');
    const prefixBadgeEl = document.getElementById('user-prefix-badge');
    const vipLabelEl = document.getElementById('user-vip-label');
    const avatarEl = document.getElementById('user-profile-avatar-img');
    const introEl = document.getElementById('user-profile-intro');
    const genderEl = document.getElementById('user-profile-gender');
    const ageEl = document.getElementById('user-profile-age');
    const postCountEl = document.getElementById('user-post-count');
    const totalLikesEl = document.getElementById('user-total-likes');
    const totalViewsEl = document.getElementById('user-total-views');

    fetch(`/api/users/${userId}/info`)
        .then(res => res.json())
        .then(data => {
            if (!data.success) {
                if (nameEl) nameEl.innerText = '用户不存在';
                window.location.href = "/login"
                return;
            }
            const user = data.user;
            const stats = data.stats;

            if (avatarEl) avatarEl.src = user.avatar;
            if (nameEl) nameEl.innerHTML = sanitizeUsernameHtml(user.name);

            if (prefixBadgeEl) {
                prefixBadgeEl.className = 'prefix-badge';
                prefixBadgeEl.innerHTML = '';
                const userId = user.id || '';
                const prefix = userId.substring(0, 2).toUpperCase();
                const rest = userId.substring(2);
                const isSpecial = prefix === 'HG' && /^0+$/.test(rest);
                let bgColor = null;
                if (isSpecial) {
                    bgColor = '#6366f1';
                } else if (prefix === 'HG') {
                    bgColor = '#3b82f6';
                } else if (prefix === 'YJ') {
                    bgColor = '#f59e0b';
                }
                if (bgColor) {
                    prefixBadgeEl.innerHTML = `
                        <svg width="22" height="22" viewBox="0 0 22 22" xmlns="http://www.w3.org/2000/svg">
                            <circle cx="11" cy="11" r="11" fill="${bgColor}"/>
                            <path d="M11 15L6 7H8L11 11L14 7H16L11 15Z" fill="white"/>
                        </svg>
                    `;
                }
            }

            if (introEl) {
                introEl.innerHTML = user.intro ? user.intro : '这个人很懒，什么都没留下~';
            }

            if (genderEl) {
                const g = user.gender;
                const gText = g === 1 || g === "1" ? '男' : g === 2 || g === "2" ? '女' : '保密';
                const gIcon = g === 1 || g === "1" ? 'fa-mars' : g === 2 || g === "2" ? 'fa-venus' : 'fa-user';
                genderEl.innerHTML = `<i class="fa ${gIcon}"></i> ${gText}`;
            }

            if (ageEl) {
                ageEl.innerHTML = `<i class="fa fa-birthday-cake"></i> ${__profileAgeDisplay(user.age)}`;
            }

            if (vipLabelEl) {
                console.log('VIP label found, user.vip:', user.vip, typeof user.vip);
                if (user.vip && user.vip !== '0') {
                    vipLabelEl.style.backgroundImage = 'url(https://op-kdocs.wpscdn.cn/odimg/web/2024-03-26-12-26/vipnew_hover.svg)';
                } else {
                    vipLabelEl.style.backgroundImage = 'url(https://op-kdocs.wpscdn.cn/odimg/web/2024-03-26-12-22/vipnormal_gray.svg)';
                }
            } else {
                console.log('VIP label element not found');
            }

            if (postCountEl && stats) postCountEl.innerText = stats.post_count;
            if (totalLikesEl && stats) totalLikesEl.innerText = stats.total_likes;
            if (totalViewsEl && stats) totalViewsEl.innerText = stats.total_views;

            if (typeof __setProfileUser === 'function') {
                __setProfileUser(user, userId);
            }
        })
        .catch(err => {
            console.error('加载用户信息失败:', err);
            if (nameEl) nameEl.innerText = '加载失败';
        });
}

function loadUserProfilePosts(userId) {
    const postsListEl = document.getElementById('user-posts-list');
    if (!postsListEl) return;

    postsListEl.innerHTML = '<p class="loading-text">加载中...</p>';

    fetch(`/api/users/${userId}/posts?page=1&page_size=20`)
        .then(res => res.json())
        .then(data => {
            if (!data.success) {
                postsListEl.innerHTML = '<p class="empty-text">加载失败</p>';
                return;
            }
            const posts = data.posts;
            if (!posts || posts.length === 0) {
                postsListEl.innerHTML = '<p class="empty-text">暂无帖子</p>';
                return;
            }

            postsListEl.innerHTML = '';
            posts.forEach(post => {
                const postEl = document.createElement('div');
                postEl.className = 'post-item';
                postEl.style.cursor = 'pointer';
                postEl.onclick = () => { window.location.href = `/post/${post.id}`; };

                const createdDate = post.created_at ? new Date(post.created_at) : null;
                const dateStr = createdDate ?
                    `${createdDate.getFullYear()}-${String(createdDate.getMonth() + 1).padStart(2, '0')}-${String(createdDate.getDate()).padStart(2, '0')}` : '-';

                const categoryMap = {
                    'general': '综合',
                    'discussion': '讨论',
                    'share': '分享',
                    'question': '提问',
                    'tutorial': '教程'
                };
                const categoryText = categoryMap[post.category] || post.category || '综合';

                postEl.innerHTML = `
                    <h3 class="post-item-title">${escapeHtml(post.title)}</h3>
                    <p class="post-item-summary">${escapeHtml(post.summary || '')}</p>
                    <div class="post-item-footer">
                        <span class="post-item-category">${categoryText}</span>
                        <div class="post-item-stats">
                            <span><i class="fa fa-eye"></i> ${post.views || 0}</span>
                            <span><i class="fa fa-thumbs-up"></i> ${post.likes || 0}</span>
                            <span><i class="fa fa-clock-o"></i> ${dateStr}</span>
                        </div>
                    </div>
                `;
                postsListEl.appendChild(postEl);
            });
        })
        .catch(err => {
            console.error('加载用户帖子失败:', err);
            postsListEl.innerHTML = '<p class="empty-text">加载失败</p>';
        });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.appendChild(document.createTextNode(text));
    return div.innerHTML;
}

function addCopyButtons() {
    const mdEl = document.getElementById('Markdown');
    if (!mdEl) return;
    const pres = mdEl.querySelectorAll('pre');
    pres.forEach(pre => {
        const btn = document.createElement('button');
        btn.className = 'md-copy-btn';
        btn.innerText = '复制';
        btn.addEventListener('click', function() {
            const code = pre.querySelector('code');
            const text = code ? code.innerText : pre.innerText;
            navigator.clipboard.writeText(text).then(() => {
                btn.innerText = '已复制';
                btn.classList.add('copied');
                setTimeout(() => {
                    btn.innerText = '复制';
                    btn.classList.remove('copied');
                }, 2000);
            }).catch(() => {
                btn.innerText = '失败';
                setTimeout(() => {
                    btn.innerText = '复制';
                }, 2000);
            });
        });
        pre.appendChild(btn);
    });
}




// 格式化当前时间函数 YYYY-MM-DD HH:mm:ss
function formatNowTime() {
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

// 缓存时间节点，避免每次全局遍历
let timeElementCache = null;
let timeUpdatePending = false;

function refreshTimeCache() {
    timeElementCache = document.querySelectorAll('.TimeWithUserNameAPI');
}

// 更新所有匹配元素
function updateTimeElements() {
    if (!timeElementCache) refreshTimeCache();
    const nowStr = formatNowTime();
    timeElementCache.forEach(el => el.textContent = nowStr);
}

// 初始化缓存并立即渲染
refreshTimeCache();
updateTimeElements();

// 每秒定时刷新所有元素
const timeTimer = setInterval(updateTimeElements, 1000);

// MutationObserver 监听DOM新增，耗时代码异步延后执行
const observer = new MutationObserver(mutations => {
    let needUpdate = false;
    for (const mut of mutations) {
        if (mut.addedNodes.length) {
            needUpdate = true;
            break;
        }
    }
    if (!needUpdate || timeUpdatePending) return;

    timeUpdatePending = true;
    // 放入异步宏任务，让出主线程
    setTimeout(() => {
        refreshTimeCache();
        updateTimeElements();
        timeUpdatePending = false;
    }, 0);
});

observer.observe(document.documentElement, {
    childList: true,
    subtree: true
});

// 页面卸载销毁资源
window.addEventListener('beforeunload', () => {
    clearInterval(timeTimer);
    observer.disconnect();
});


function UpdataUserProfileGender(NEW){
    if (["0", "1", "2"].includes(NEW)){
        fetch("/api/users/change",{
            method: 'POST',
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                'Info': {
                    "gender": NEW
                }
            })
        })
            .then(res => res.json())
            .then(data => {
                console.log(data);
                if (data["success"] === true) {
                    initMouseLinuxPage();
                }else{
                    console.error(data.get("message") ?? "");
                }
            })
    }
}


function Action(){
    const worldInput = document.getElementById('world-chat-input');
    if (worldInput) {
        worldInput.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                SendWorldMessage();
            }
        });
    }
    const worldDom = document.getElementById('WorldMessageDOM');
    if (worldDom) {
        worldDom.addEventListener('click', function(e) {
            const btn = e.target.closest('.world-msg-reply-btn');
            if (btn) {
                const msgId = btn.dataset.msgId;
                const msgEl = worldDom.querySelector(`.world-msg[data-msg-id="${msgId}"]`);
                if (msgEl) {
                    const nameEl = msgEl.querySelector('.world-msg-name');
                    const name = nameEl ? nameEl.textContent.trim() : '匿名';
                    __setWorldReply(msgId, name);
                }
            }
        });
        const cached = __worldLoadMessages();
        if (cached && cached.length > 0) {
            WriteInWorldDom(cached);
        }
    }
    const searchInput = document.getElementById('search_input');
    const searchBtn = document.getElementById('search_button');
    if (searchInput && searchBtn) {
        const doSearch = function() {
            const kw = searchInput.value.trim();
            if (kw) {
                window.location.href = '/search?k=' + encodeURIComponent(kw);
            }
        };
        searchBtn.addEventListener('click', doSearch);
        searchInput.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                doSearch();
            }
        });
    }
}

let genderInitDone = false;
function initGenderSelect() {
    if (genderInitDone) return;
    const wrapper = document.querySelector('.gender-selector-wrapper');
    if (!wrapper) return;
    genderInitDone = true;
    window.getSelectedGender = function () {
        const selectedRadio = wrapper.querySelector('input[name="gender-selector-gender"]:checked');
        if (!selectedRadio) return null;
        UpdataUserProfileGender(selectedRadio.value);
    }
}

function GenderCardToYes() {
    initGenderSelect();
    if (window.getSelectedGender) getSelectedGender();
}

let WroldALL = null;
let __worldChatActive = false;
let __worldLastSendTime = 0;
let __worldAvatarCache = {};
let __worldAvatarLoading = {};
let __worldInactiveTimer = null;
let __worldIdleMode = false;
let __worldWarned = false;
let __worldLastActivity = 0;
let __worldBanned = false;
let __worldPageHidden = false;

const __WORLD_SEND_INTERVAL = 2000;
const __WORLD_IDLE_THRESHOLD = 2 * 60 * 1000;
const __WORLD_BAN_THRESHOLD = 10 * 60 * 1000;
const __WORLD_POLL_NORMAL = 3000;
const __WORLD_POLL_IDLE = 15000;
const __WORLD_LOCAL_STORAGE_KEY = 'fairy_world_messages';

function __worldSaveMessages(messages) {
    try {
        localStorage.setItem(__WORLD_LOCAL_STORAGE_KEY, JSON.stringify(messages));
    } catch (e) {}
}

function __worldLoadMessages() {
    try {
        const stored = localStorage.getItem(__WORLD_LOCAL_STORAGE_KEY);
        if (stored) {
            return JSON.parse(stored);
        }
    } catch (e) {}
    return null;
}

function __getWorldAvatar(senderId, callback) {
    if (!senderId) { callback(null); return; }
    if (__worldAvatarCache[senderId] !== undefined) { callback(__worldAvatarCache[senderId]); return; }
    if (__worldAvatarLoading[senderId]) {
        const check = setInterval(() => {
            if (__worldAvatarCache[senderId] !== undefined) {
                clearInterval(check);
                callback(__worldAvatarCache[senderId]);
            }
        }, 50);
        setTimeout(() => clearInterval(check), 5000);
        return;
    }
    __worldAvatarLoading[senderId] = true;
    fetch(`/api/users/${senderId}/info`)
        .then(res => res.json())
        .then(data => {
            const avatar = (data && data.user && data.user.avatar) ? data.user.avatar : null;
            __worldAvatarCache[senderId] = avatar;
            delete __worldAvatarLoading[senderId];
            callback(avatar);
        })
        .catch(() => {
            __worldAvatarCache[senderId] = null;
            delete __worldAvatarLoading[senderId];
            callback(null);
        });
}

function OpenTheWorld() {
    if (__worldBanned) {
        __showWorldBannedCard();
        return;
    }
    __showWorldWarningCard();
}

function __showWorldWarningCard() {
    UpdataWindowsCardWithCenterSreen(`
<div style="padding:8px 4px 4px; text-align:center;">
    <div style="font-size:28px; margin-bottom:12px;">
        <i class="fa fa-exclamation-triangle" style="color:var(--color-text-accent);"></i>
    </div>
    <div style="font-size:18px; color:var(--color-text-primary); margin-bottom:12px; letter-spacing:2px;">世界频道使用须知</div>
    <div style="font-size:14px; color:var(--color-text-tertiary); line-height:1.8; margin-bottom:18px; text-align:left; padding:0 8px;">
        请节约使用世界频道，长时间挂机会被检测并暂时禁用此功能。<br>
        · 2分钟无操作将自动降频<br>
        · 10分钟挂机将被禁用<br>
        · 页面隐藏时自动暂停获取
    </div>
    <div style="display:flex; gap:10px; justify-content:center;">
        <button onclick="ShowOrhidenWindowsCardWithCenterSreen(0)" style="padding:8px 20px; border:1px solid var(--color-border-card); background:transparent; color:var(--color-text-secondary); border-radius:8px; cursor:pointer; font-family:inherit; font-size:14px;">取消</button>
        <button onclick="__confirmEnterWorld()" style="padding:8px 20px; background:var(--color-primary); color:#fff; border:none; border-radius:8px; cursor:pointer; font-family:inherit; font-size:14px;">我已知晓，进入</button>
    </div>
</div>
`);
}

function __showWorldIdleCard() {
    UpdataWindowsCardWithCenterSreen(`
<div style="padding:8px 4px 4px; text-align:center;">
    <div style="font-size:28px; margin-bottom:12px;">
        <i class="fa fa-coffee" style="color:var(--color-text-tertiary);"></i>
    </div>
    <div style="font-size:18px; color:var(--color-text-primary); margin-bottom:12px; letter-spacing:2px;">已进入节能模式</div>
    <div style="font-size:14px; color:var(--color-text-tertiary); line-height:1.8; margin-bottom:18px;">
        检测到您长时间未操作，已降低消息刷新频率。<br>
        点击任意位置即可恢复正常。
    </div>
    <button onclick="ShowOrhidenWindowsCardWithCenterSreen(0)" style="padding:8px 20px; background:var(--color-primary); color:#fff; border:none; border-radius:8px; cursor:pointer; font-family:inherit; font-size:14px;">知道了</button>
</div>
`);
}

function __showWorldBannedCard() {
    UpdataWindowsCardWithCenterSreen(`
<div style="padding:8px 4px 4px; text-align:center;">
    <div style="font-size:28px; margin-bottom:12px;">
        <i class="fa fa-ban" style="color:#ef4444;"></i>
    </div>
    <div style="font-size:18px; color:var(--color-text-primary); margin-bottom:12px; letter-spacing:2px;">功能已被禁用</div>
    <div style="font-size:14px; color:var(--color-text-tertiary); line-height:1.8; margin-bottom:18px;">
        检测到长时间挂机，世界频道已被暂时禁用。<br>
        请刷新页面后重新进入。
    </div>
    <button onclick="location.reload()" style="padding:8px 20px; background:var(--color-primary); color:#fff; border:none; border-radius:8px; cursor:pointer; font-family:inherit; font-size:14px;">刷新页面</button>
</div>
`);
}

function __confirmEnterWorld() {
    ShowOrhidenWindowsCardWithCenterSreen(0);
    ToggleWorldChat();
}

function __worldKickActivity() {
    __worldLastActivity = Date.now();
    if (__worldBanned) return;
    if (__worldIdleMode) {
        __worldIdleMode = false;
        __worldWarned = false;
        __worldRestartPolling();
        const statusEl = document.getElementById('world-chat-status');
        if (statusEl) { statusEl.textContent = '已连接'; statusEl.style.color = 'var(--color-success,#10b981)'; }
    }
}

function __worldCheckIdle() {
    if (__worldBanned) return;
    const elapsed = Date.now() - __worldLastActivity;
    if (elapsed >= __WORLD_BAN_THRESHOLD) {
        __worldBanned = true;
        __worldStopAll();
        __showWorldBannedCard();
        return;
    }
    if (elapsed >= __WORLD_IDLE_THRESHOLD && !__worldIdleMode) {
        __worldIdleMode = true;
        if (WroldALL) clearInterval(WroldALL);
        WroldALL = setInterval(FetchWorldMessages, __WORLD_POLL_IDLE);
        const statusEl = document.getElementById('world-chat-status');
        if (statusEl) { statusEl.textContent = '节能模式'; statusEl.style.color = 'var(--color-text-tertiary,#9ca3af)'; }
        if (!__worldWarned) {
            __worldWarned = true;
            __showWorldIdleCard();
        }
    }
}

function __worldStopAll() {
    __worldChatActive = false;
    if (WroldALL) {
        clearInterval(WroldALL);
        WroldALL = null;
    }
    if (__worldInactiveTimer) {
        clearInterval(__worldInactiveTimer);
        __worldInactiveTimer = null;
    }
    const btn = document.getElementById('world-chat-toggle');
    const statusEl = document.getElementById('world-chat-status');
    const sendBtn = document.getElementById('world-chat-send');
    if (btn) {
        btn.textContent = '开始获取';
        btn.setAttribute('onclick', 'OpenTheWorld()');
    }
    if (statusEl) { statusEl.textContent = '已断开'; statusEl.style.color = 'var(--color-text-tertiary,#9ca3af)'; }
    if (sendBtn) sendBtn.disabled = true;
}

function __worldRestartPolling() {
    if (!__worldChatActive) return;
    if (__worldPageHidden) return;
    if (WroldALL) {
        clearInterval(WroldALL);
        WroldALL = null;
    }
    WroldALL = setInterval(FetchWorldMessages, __worldIdleMode ? __WORLD_POLL_IDLE : __WORLD_POLL_NORMAL);
}

function ToggleWorldChat() {
    const btn = document.getElementById('world-chat-toggle');
    const statusEl = document.getElementById('world-chat-status');
    const sendBtn = document.getElementById('world-chat-send');
    if (__worldChatActive) {
        __worldStopAll();
        if (btn) btn.setAttribute('onclick', 'OpenTheWorld()');
    } else {
        if (__worldBanned) {
            __showWorldBannedCard();
            return;
        }
        __worldChatActive = true;
        __worldLastActivity = Date.now();
        __worldIdleMode = false;
        __worldWarned = false;
        if (btn) {
            btn.textContent = '停止获取';
            btn.setAttribute('onclick', 'ToggleWorldChat()');
        }
        if (statusEl) { statusEl.textContent = '已连接'; statusEl.style.color = 'var(--color-success,#10b981)'; }
        if (sendBtn && typeof UserId !== 'undefined' && UserId) sendBtn.disabled = false;
        __worldRestartPolling();
        if (!__worldInactiveTimer) {
            __worldInactiveTimer = setInterval(__worldCheckIdle, 30000);
        }
        if (!__worldPageListenerBound) {
            __worldBindPageListeners();
        }
        if (!__worldActivityListenerBound) {
            __worldBindActivityListeners();
        }
    }
}

let __worldPageListenerBound = false;
let __worldActivityListenerBound = false;

function __worldBindPageListeners() {
    __worldPageListenerBound = true;
    document.addEventListener('visibilitychange', function() {
        if (!__worldChatActive) return;
        if (document.hidden) {
            __worldPageHidden = true;
            if (WroldALL) {
                clearInterval(WroldALL);
                WroldALL = null;
            }
            const statusEl = document.getElementById('world-chat-status');
            if (statusEl) { statusEl.textContent = '已暂停'; statusEl.style.color = 'var(--color-text-tertiary,#9ca3af)'; }
        } else {
            __worldPageHidden = false;
            __worldKickActivity();
            const statusEl = document.getElementById('world-chat-status');
            if (statusEl) {
                if (__worldIdleMode) { statusEl.textContent = '节能模式'; statusEl.style.color = 'var(--color-text-tertiary,#9ca3af)'; }
                else { statusEl.textContent = '已连接'; statusEl.style.color = 'var(--color-success,#10b981)'; }
            }
            if (!__worldIdleMode) {
                __worldRestartPolling();
            }
        }
    });
}

function __worldBindActivityListeners() {
    __worldActivityListenerBound = true;
    const events = ['mousedown', 'keydown', 'touchstart', 'scroll', 'focus'];
    events.forEach(function(evt) {
        document.addEventListener(evt, function() {
            if (__worldChatActive) __worldKickActivity();
        }, true);
    });
}

function FetchWorldMessages() {
    fetch('/api/World/ALL')
        .then(res => res.json())
        .then(data => { WriteInWorldDom(data); })
        .catch(() => {});
}

let __worldLastMsgSignature = '';
let __worldReplyTarget = null;
let __worldMessagesData = [];

function WriteInWorldDom(data) {
    const dom = document.getElementById('WorldMessageDOM');
    if (!dom) return;
    __worldMessagesData = data;
    if (!data || data.length === 0) {
        const hasMessages = dom.querySelector('.world-msg');
        if (!hasMessages && !dom.querySelector('.world-chat-empty')) {
            dom.innerHTML = '<div class="world-chat-empty">暂无消息，快来抢沙发~</div>';
        }
        __worldLastMsgSignature = '';
        return;
    }
    const sig = data.map(m => m.id + '|' + m.sender_id + '|' + m.content + '|' + (m.parent_id || '') + '|' + (m.created_at || '')).join(';;');
    if (sig === __worldLastMsgSignature) return;
    __worldLastMsgSignature = sig;

    __worldSaveMessages(data);

    const myId = (typeof UserId !== 'undefined') ? UserId : null;
    const isEmpty = dom.querySelector('.world-chat-empty') || !dom.querySelector('.world-msg');
    const oldSigs = new Set();
    dom.querySelectorAll('.world-msg[data-sig]').forEach(el => oldSigs.add(el.dataset.sig));

    const parentMap = {};
    data.forEach(m => { if (m.id) parentMap[m.id] = m; });

    let html = '';
    const needFetch = [];
    for (let i = data.length - 1; i >= 0; i--) {
        const msg = data[i];
        const msgSig = (msg.id || '') + '|' + (msg.sender_id || '') + '|' + (msg.created_at || '') + '|' + (msg.content || '') + '|' + (msg.parent_id || '');
        if (!isEmpty && oldSigs.has(msgSig)) continue;
        const isMe = myId && msg.sender_id === myId;
        const name = msg.sender_name || '匿名';
        let time = '';
        if (msg.created_at) {
            let ts = msg.created_at;
            if (!/[Z+\-]\d{2}:\d{2}$/.test(ts) && !ts.endsWith('Z')) ts += 'Z';
            time = new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        }
        const avatar = msg.sender_id && __worldAvatarCache[msg.sender_id] !== undefined ? __worldAvatarCache[msg.sender_id] : null;
        const avatarHtml = avatar
            ? `<img src="${escapeHtml(avatar)}" alt="" class="world-msg-avatar-img">`
            : '<i class="fa fa-user world-msg-avatar-fa"></i>';
        const avatarLink = msg.sender_id && !isMe
            ? `<a href="/users/${escapeHtml(msg.sender_id)}" class="world-msg-avatar-link">${avatarHtml}</a>`
            : avatarHtml;

        let replyHtml = '';
        if (msg.parent_id && parentMap[msg.parent_id]) {
            const pMsg = parentMap[msg.parent_id];
            const pName = pMsg.sender_name || '匿名';
            const pContent = (pMsg.content || '').substring(0, 50);
            replyHtml = `<div class="world-msg-reply" onclick="__scrollToWorldMsg(${pMsg.id})">
                <i class="fa fa-reply"></i>
                <span class="world-reply-name Username">${sanitizeUsernameHtml(pName)}${getUserPrefixBadge(pMsg.sender_id)}</span>
                <span class="world-reply-content">${escapeHtml(pContent)}${pMsg.content.length > 50 ? '...' : ''}</span>
            </div>`;
        }

        html += `<div class="world-msg ${isMe ? 'world-msg-me' : ''}" data-msg-id="${msg.id || ''}" data-sender="${escapeHtml(msg.sender_id || '')}" data-sig="${escapeHtml(msgSig)}">
            <div class="world-msg-avatar">${avatarLink}</div>
            <div class="world-msg-body">
                <div class="world-msg-header">
                    <div class="world-msg-name Username">${sanitizeUsernameHtml(name)}${getUserPrefixBadge(msg.sender_id)}</div>
                    <button class="world-msg-reply-btn" data-msg-id="${msg.id || ''}" title="引用回复"><i class="fa fa-reply"></i></button>
                </div>
                ${replyHtml}
                <div class="world-msg-bubble">${escapeHtml(msg.content || '')}</div>
                <div class="world-msg-time">${time}</div>
            </div>
        </div>`;
        if (msg.sender_id && __worldAvatarCache[msg.sender_id] === undefined && !__worldAvatarLoading[msg.sender_id]) {
            needFetch.push(msg.sender_id);
        }
    }

    if (isEmpty) {
        dom.innerHTML = html;
    } else if (html) {
        dom.insertAdjacentHTML('beforeend', html);
    }
    if (html) dom.scrollTop = dom.scrollHeight;

    needFetch.forEach(sid => {
        __getWorldAvatar(sid, function(avatar) {
            const els = dom.querySelectorAll(`.world-msg[data-sender="${sid}"] .world-msg-avatar`);
            els.forEach(el => {
                const link = el.querySelector('.world-msg-avatar-link');
                if (link) {
                    if (avatar && !link.querySelector('.world-msg-avatar-img')) {
                        link.innerHTML = `<img src="${escapeHtml(avatar)}" alt="" class="world-msg-avatar-img">`;
                    }
                } else if (avatar && !el.querySelector('.world-msg-avatar-img')) {
                    el.innerHTML = `<img src="${escapeHtml(avatar)}" alt="" class="world-msg-avatar-img">`;
                }
            });
        });
    });
}

function SendWorldMessage() {
    const input = document.getElementById('world-chat-input');
    if (!input) return;
    const content = input.value.trim();
    if (!content) return;
    __worldKickActivity();
    const now = Date.now();
    if (now - __worldLastSendTime < __WORLD_SEND_INTERVAL) {
        const remain = Math.ceil((__WORLD_SEND_INTERVAL - (now - __worldLastSendTime)) / 100) / 10;
        const sendBtn = document.getElementById('world-chat-send');
        if (sendBtn) {
            const orig = sendBtn.innerHTML;
            sendBtn.innerHTML = `<i class="fa fa-clock-o"></i> ${remain}s`;
            sendBtn.disabled = true;
            setTimeout(() => {
                if (sendBtn) { sendBtn.innerHTML = orig; sendBtn.disabled = false; }
            }, __WORLD_SEND_INTERVAL - (now - __worldLastSendTime));
        }
        return;
    }
    __worldLastSendTime = now;
    const sendBtn = document.getElementById('world-chat-send');
    if (sendBtn) { sendBtn.disabled = true; sendBtn.innerHTML = '<i class="fa fa-spinner fa-spin"></i> 发送中'; }
    fetch('/api/World/Send', {
        method: 'POST',
        headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: content, parent_id: __worldReplyTarget })
    })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                input.value = '';
                __clearWorldReply();
            } else {
                alert(data.message || '发送失败');
            }
        })
        .catch(() => { alert('网络错误，发送失败'); })
        .finally(() => {
            if (sendBtn) { sendBtn.disabled = false; sendBtn.innerHTML = '<i class="fa fa-paper-plane"></i> 发送'; }
        });
}

function __setWorldReply(msgId, name) {
    __worldReplyTarget = msgId;
    const input = document.getElementById('world-chat-input');
    if (input) {
        input.placeholder = `回复 ${name}...`;
        input.focus();
    }
    const replyIndicator = document.getElementById('world-reply-indicator');
    if (!replyIndicator) {
        const indicator = document.createElement('div');
        indicator.id = 'world-reply-indicator';
        indicator.className = 'world-reply-indicator';
        indicator.innerHTML = `<span>回复 <b class="Username">${sanitizeUsernameHtml(name)}</b></span><button onclick="__clearWorldReply()"><i class="fa fa-times"></i></button>`;
        input.parentNode.insertBefore(indicator, input);
    } else {
        replyIndicator.innerHTML = `<span>回复 <b class="Username">${sanitizeUsernameHtml(name)}</b></span><button onclick="__clearWorldReply()"><i class="fa fa-times"></i></button>`;
    }
}

function __clearWorldReply() {
    __worldReplyTarget = null;
    const input = document.getElementById('world-chat-input');
    if (input) input.placeholder = '输入消息...';
    const replyIndicator = document.getElementById('world-reply-indicator');
    if (replyIndicator) replyIndicator.remove();
}

function __scrollToWorldMsg(msgId) {
    const dom = document.getElementById('WorldMessageDOM');
    if (!dom) return;
    const el = dom.querySelector(`.world-msg[data-msg-id="${msgId}"]`);
    if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.add('world-msg-highlight');
        setTimeout(() => el.classList.remove('world-msg-highlight'), 1500);
    }
}







// ==================== 论坛帖子系统 ====================

let __forumCurrentPage = 1;
let __forumCurrentCategory = 'all';
let __forumLoading = false;
let __forumHasMore = true;

const CATEGORY_LABELS = {
    'general': '综合',
    'talk': '闲聊',
    'question': '求助',
    'share': '分享',
    'creative': '创作'
};

const CATEGORY_COLORS = {
    'general': '#6A8C89',
    'talk': '#f59e0b',
    'question': '#ef4444',
    'share': '#10b981',
    'creative': '#8b5cf6'
};

function initForumPage() {
    const list = document.getElementById('forum-post-list');
    if (!list) return;

    __forumCurrentPage = 1;
    __forumCurrentCategory = 'all';
    __forumHasMore = true;

    const tabs = document.querySelectorAll('.forum-tab');
    tabs.forEach(tab => {
        tab.addEventListener('click', function() {
            tabs.forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            __forumCurrentCategory = this.dataset.category;
            __forumCurrentPage = 1;
            __forumHasMore = true;
            list.innerHTML = '<div class="forum-loading">加载中...</div>';
            loadForumPosts();
        });
    });

    loadForumPosts();
}

function loadForumPosts() {
    const list = document.getElementById('forum-post-list');
    if (!list || __forumLoading || !__forumHasMore) return;
    __forumLoading = true;

    const category = __forumCurrentCategory === 'all' ? null : __forumCurrentCategory;
    let url = `/api/posts?page=${__forumCurrentPage}&page_size=20`;
    if (category) url += `&category=${encodeURIComponent(category)}`;

    fetch(url)
        .then(res => res.json())
        .then(data => {
            if (!data.success || !data.posts) {
                list.innerHTML = '<div class="forum-empty">加载失败</div>';
                return;
            }
            const posts = data.posts;
            const isFirstPage = __forumCurrentPage === 1;

            if (posts.length === 0 && isFirstPage) {
                list.innerHTML = '<div class="forum-empty">暂无帖子，快来发第一篇吧~</div>';
                __forumHasMore = false;
                return;
            }

            if (posts.length < 20) {
                __forumHasMore = false;
            }

            let html = '';
            posts.forEach(post => {
                html += renderPostCard(post);
            });

            if (isFirstPage) {
                list.innerHTML = html;
            } else {
                list.insertAdjacentHTML('beforeend', html);
            }

            const loadMore = document.getElementById('forum-load-more');
            if (loadMore) {
                loadMore.style.display = __forumHasMore ? 'flex' : 'none';
            }
        })
        .catch(() => {
            if (__forumCurrentPage === 1) {
                list.innerHTML = '<div class="forum-empty">加载失败</div>';
            }
        })
        .finally(() => {
            __forumLoading = false;
        });
}

function loadMorePosts() {
    __forumCurrentPage++;
    loadForumPosts();
}

let __searchCurrentPage = 1;
let __searchKeyword = '';
let __searchLoading = false;
let __searchHasMore = true;

function initSearchPage() {
    const list = document.getElementById('search-post-list');
    if (!list) return;

    const params = new URLSearchParams(window.location.search);
    __searchKeyword = params.get('k') || '';
    __searchCurrentPage = 1;
    __searchHasMore = true;

    const subtitle = document.getElementById('search-subtitle');
    if (subtitle) {
        subtitle.textContent = __searchKeyword ? `关键词：${__searchKeyword}` : '请输入搜索关键词';
    }

    if (!__searchKeyword) {
        list.innerHTML = '<div class="forum-empty">请输入搜索关键词</div>';
        return;
    }

    loadSearchResults();
}

function loadSearchResults() {
    const list = document.getElementById('search-post-list');
    if (!list || __searchLoading || !__searchHasMore) return;
    __searchLoading = true;

    let url = `/api/search?k=${encodeURIComponent(__searchKeyword)}&page=${__searchCurrentPage}&page_size=20`;

    fetch(url)
        .then(res => res.json())
        .then(data => {
            if (!data.success || !data.posts) {
                list.innerHTML = '<div class="forum-empty">搜索失败</div>';
                return;
            }
            const posts = data.posts;
            const isFirstPage = __searchCurrentPage === 1;

            if (posts.length === 0 && isFirstPage) {
                list.innerHTML = '<div class="forum-empty">没有找到相关帖子</div>';
                __searchHasMore = false;
                return;
            }

            if (posts.length < 20) {
                __searchHasMore = false;
            }

            let html = '';
            posts.forEach(post => {
                html += renderPostCard(post);
            });

            if (isFirstPage) {
                list.innerHTML = html;
            } else {
                list.insertAdjacentHTML('beforeend', html);
            }

            const loadMore = document.getElementById('search-load-more');
            if (loadMore) {
                loadMore.style.display = __searchHasMore ? 'flex' : 'none';
            }
        })
        .catch(() => {
            if (__searchCurrentPage === 1) {
                list.innerHTML = '<div class="forum-empty">搜索失败</div>';
            }
        })
        .finally(() => {
            __searchLoading = false;
        });
}

function loadMoreSearchResults() {
    __searchCurrentPage++;
    loadSearchResults();
}

function renderPostCard(post) {
    const catColor = CATEGORY_COLORS[post.category] || '#6A8C89';
    const catLabel = CATEGORY_LABELS[post.category] || post.category;
    let summary = post.summary || '';
    summary = summary.replace(/<[^>]+>/g, '').substring(0, 100);

    let timeStr = '';
    if (post.created_at) {
        let ts = post.created_at;
        if (!/[Z+\-]\d{2}:\d{2}$/.test(ts) && !ts.endsWith('Z')) ts += 'Z';
        const d = new Date(ts);
        const now = new Date();
        const diff = (now - d) / 1000;
        if (diff < 60) timeStr = '刚刚';
        else if (diff < 3600) timeStr = Math.floor(diff / 60) + '分钟前';
        else if (diff < 86400) timeStr = Math.floor(diff / 3600) + '小时前';
        else if (diff < 2592000) timeStr = Math.floor(diff / 86400) + '天前';
        else timeStr = d.toLocaleDateString();
    }

    return `
<a class="post-card" href="/post/${escapeHtml(post.id)}">
    <div class="post-card-left">
        <div class="post-card-avatar">
            <img src="${escapeHtml(post.user_avatar || '')}" alt="" />
        </div>
    </div>
    <div class="post-card-body">
        <div class="post-card-header">
            <span class="post-card-category" style="background:${catColor}22;color:${catColor};">${catLabel}</span>
            <span class="post-card-author Username">${sanitizeUsernameHtml(post.user_name || '匿名')}${getUserPrefixBadge(post.user_id)}</span>
            <span class="post-card-time">${timeStr}</span>
        </div>
        <h3 class="post-card-title">${escapeHtml(post.title)}</h3>
        <p class="post-card-summary">${escapeHtml(summary)}${summary.length >= 100 ? '...' : ''}</p>
        <div class="post-card-footer">
            <span class="post-card-stats">
                <i class="fa fa-eye"></i> ${post.views || 0}
            </span>
            <span class="post-card-stats">
                <i class="fa fa-thumbs-up"></i> ${post.likes || 0}
            </span>
            <span class="post-card-stats">
                <i class="fa fa-comment"></i> 评论
            </span>
        </div>
    </div>
</a>`;
}


// ==================== 帖子详情 ====================

let __currentPostId = null;
let __postLiked = false;

function initPostDetailPage() {
    const container = document.getElementById('post-detail-container');
    if (!container) return;

    const path = window.location.pathname;
    const match = path.match(/\/post\/([^/]+)/);
    if (!match) {
        container.innerHTML = '<div class="post-error">帖子不存在</div>';
        return;
    }
    __currentPostId = match[1];
    __postLiked = false;

    fetch(`/api/posts/${__currentPostId}`)
        .then(res => res.json())
        .then(data => {
            if (!data.success) {
                container.innerHTML = '<div class="post-error">帖子不存在</div>';
                return;
            }
            renderPostDetail(data.post, data.comments);
        })
        .catch(() => {
            container.innerHTML = '<div class="post-error">加载失败</div>';
        });
}

let __commentReplyTarget = null;

function renderPostDetail(post, comments) {
    const container = document.getElementById('post-detail-container');
    if (!container) return;

    __commentReplyTarget = null;

    const catColor = CATEGORY_COLORS[post.category] || '#6A8C89';
    const catLabel = CATEGORY_LABELS[post.category] || post.category;

    let timeStr = '';
    if (post.created_at) {
        let ts = post.created_at;
        if (!/[Z+\-]\d{2}:\d{2}$/.test(ts) && !ts.endsWith('Z')) ts += 'Z';
        const d = new Date(ts);
        timeStr = d.toLocaleString();
    }

    const parentMap = {};
    const replyMap = {};
    if (comments && comments.length > 0) {
        comments.forEach(c => {
            parentMap[c.id] = c;
            if (c.parent_id) {
                if (!replyMap[c.parent_id]) replyMap[c.parent_id] = [];
                replyMap[c.parent_id].push(c);
            }
        });
    }

    let commentsHtml = '';
    if (comments && comments.length > 0) {
        const mainComments = comments.filter(c => !c.parent_id).reverse();
        mainComments.forEach(c => {
            commentsHtml += renderComment(c, parentMap);
            const replies = replyMap[c.id];
            if (replies && replies.length > 0) {
                const visibleReplies = replies.slice(0, 2).reverse();
                const hiddenReplies = replies.slice(2).reverse();
                let repliesHtml = '<div class="comment-replies">';
                visibleReplies.forEach(r => {
                    repliesHtml += renderComment(r, parentMap, true);
                });
                if (hiddenReplies.length > 0) {
                    repliesHtml += `<button class="comment-replies-toggle" data-parent-id="${c.id}" onclick="__toggleCommentReplies('${c.id}')">
                        <i class="fa fa-chevron-down"></i> 展开${hiddenReplies.length}条回复
                    </button>`;
                    repliesHtml += `<div class="comment-replies-hidden" data-parent-id="${c.id}" style="display: none;">`;
                    hiddenReplies.forEach(r => {
                        repliesHtml += renderComment(r, parentMap, true);
                    });
                    repliesHtml += '</div>';
                }
                repliesHtml += '</div>';
                commentsHtml += repliesHtml;
            }
        });
    } else {
        commentsHtml = '<div class="comment-empty">暂无评论，快来抢沙发~</div>';
    }

    const deleteBtnHtml = UserId && post.user_id === UserId ?
        `<button class="post-action-btn post-delete-btn" onclick="deletePost('${post.id}')"><i class="fa fa-trash-o"></i><span>删除</span></button>` : '';

    container.innerHTML = `
<div class="post-detail">
    <div class="post-detail-header">
        <a href="javascript:history.back()" class="post-back-btn">
            <i class="fa fa-arrow-left"></i> 返回
        </a>
    </div>

    <article class="post-content">
        <div class="post-meta-top">
            <span class="post-category-badge" style="background:${catColor}22;color:${catColor};">${catLabel}</span>
        </div>
        <h1 class="post-title">${escapeHtml(post.title)}</h1>

        <div class="post-author-row">
            <a href="/users/${escapeHtml(post.user_id)}" class="post-author-avatar">
                <img src="${escapeHtml(post.user_avatar || '')}" alt="" />
            </a>
            <div class="post-author-info">
                <a href="/users/${escapeHtml(post.user_id)}" class="post-author-name Username">${sanitizeUsernameHtml(post.user_name || '匿名')}${getUserPrefixBadge(post.user_id)}</a>
                <div class="post-author-meta">
                    <span>${timeStr}</span>
                    <span>·</span>
                    <span><i class="fa fa-eye"></i> ${post.views || 0}</span>
                </div>
            </div>
        </div>

        <div class="post-body-html">
            ${post.content || ''}
        </div>

        <div class="post-actions">
            <button class="post-action-btn ${__postLiked ? 'liked' : ''}" id="post-like-btn" onclick="togglePostLike()">
                <i class="fa fa-thumbs-up"></i>
                <span id="post-like-count">${post.likes || 0}</span>
            </button>
            <button class="post-action-btn" onclick="document.getElementById('comment-input').focus()">
                <i class="fa fa-comment"></i>
                <span>${comments ? comments.filter(c => !c.parent_id).length : 0}</span>
            </button>
            <button class="post-action-btn" onclick="sharePost()">
                <i class="fa fa-share-alt"></i>
                <span>分享</span>
            </button>
            ${deleteBtnHtml}
        </div>
    </article>

    <div class="comment-section">
        <div class="comment-section-title">评论区</div>
        <div class="comment-input-bar">
            <input type="text" id="comment-input" placeholder="写下你的评论..." maxlength="500" />
            <button class="comment-send-btn" onclick="submitComment()">发送</button>
        </div>
        <div class="comment-list" id="comment-list">
            ${commentsHtml}
        </div>
    </div>
</div>`;

    const commentInput = document.getElementById('comment-input');
    if (commentInput) {
        commentInput.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                submitComment();
            }
        });
    }

    const commentList = document.getElementById('comment-list');
    if (commentList) {
        commentList.addEventListener('click', function(e) {
            const replyBtn = e.target.closest('.comment-reply-btn');
            if (replyBtn) {
                const commentId = replyBtn.dataset.commentId;
                const userName = replyBtn.dataset.userName;
                __setCommentReply(commentId, userName);
            }
        });
    }
}

function __setCommentReply(commentId, userName) {
    __commentReplyTarget = commentId;
    const input = document.getElementById('comment-input');
    if (input) {
        input.placeholder = `回复 ${userName}...`;
        input.focus();
    }
    const indicator = document.getElementById('comment-reply-indicator');
    if (!indicator) {
        const ind = document.createElement('div');
        ind.id = 'comment-reply-indicator';
        ind.className = 'comment-reply-indicator';
        ind.innerHTML = `<span>回复 <b class="Username">${sanitizeUsernameHtml(userName)}</b></span><button onclick="__clearCommentReply()"><i class="fa fa-times"></i></button>`;
        input.parentNode.insertBefore(ind, input);
    } else {
        indicator.innerHTML = `<span>回复 <b class="Username">${sanitizeUsernameHtml(userName)}</b></span><button onclick="__clearCommentReply()"><i class="fa fa-times"></i></button>`;
    }
}

function __clearCommentReply() {
    __commentReplyTarget = null;
    const input = document.getElementById('comment-input');
    if (input) input.placeholder = '写下你的评论...';
    const indicator = document.getElementById('comment-reply-indicator');
    if (indicator) indicator.remove();
}

function __toggleCommentReplies(parentId) {
    const hiddenEl = document.querySelector(`.comment-replies-hidden[data-parent-id="${parentId}"]`);
    const toggleBtn = document.querySelector(`.comment-replies-toggle[data-parent-id="${parentId}"]`);
    if (hiddenEl && toggleBtn) {
        if (hiddenEl.style.display === 'none' || !hiddenEl.style.display) {
            hiddenEl.style.display = 'block';
            toggleBtn.innerHTML = '<i class="fa fa-chevron-up"></i> 收起回复';
        } else {
            hiddenEl.style.display = 'none';
            const count = hiddenEl.querySelectorAll('.comment-item-reply').length;
            toggleBtn.innerHTML = `<i class="fa fa-chevron-down"></i> 展开${count}条回复`;
        }
    }
}

function togglePostLike() {
    if (!__currentPostId) return;
    const btn = document.getElementById('post-like-btn');
    if (!btn || !UserId) {
        window.location.href = '/login';
        return;
    }
    if (__postLiked) return;

    fetch(`/api/posts/${__currentPostId}/like`, { method: 'POST' })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                __postLiked = true;
                btn.classList.add('liked');
                const count = document.getElementById('post-like-count');
                if (count) count.textContent = data.likes || 0;
            }
        })
        .catch(() => {});
}

function sharePost() {
    if (navigator.share) {
        navigator.share({
            title: document.title,
            url: window.location.href
        });
    } else {
        navigator.clipboard && navigator.clipboard.writeText(window.location.href);
        alert('链接已复制到剪贴板');
    }
}

function deletePost(postId) {
    if (!postId || !UserId) return;
    if (!confirm('确定要删除这篇帖子吗？删除后无法恢复。')) return;
    fetch(`/api/posts/${postId}/delete`, {
        method: 'POST'
    })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                alert('帖子已删除');
                window.location.href = '/forum';
            } else {
                alert(data.message || '删除失败');
            }
        })
        .catch(() => { alert('网络错误'); });
}

function deleteComment(commentId) {
    if (!commentId || !UserId) return;
    if (!confirm('确定要删除这条评论吗？')) return;
    fetch(`/api/comments/${commentId}/delete`, {
        method: 'POST'
    })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                const el = document.querySelector(`.comment-item[data-comment-id="${commentId}"]`);
                if (el) {
                    el.style.opacity = '0';
                    setTimeout(() => el.remove(), 300);
                }
            } else {
                alert(data.message || '删除失败');
            }
        })
        .catch(() => { alert('网络错误'); });
}

function renderComment(c, parentMap, isReply = false) {
    let timeStr = '';
    if (c.created_at) {
        let ts = c.created_at;
        if (!/[Z+\-]\d{2}:\d{2}$/.test(ts) && !ts.endsWith('Z')) ts += 'Z';
        const d = new Date(ts);
        const now = new Date();
        const diff = (now - d) / 1000;
        if (diff < 60) timeStr = '刚刚';
        else if (diff < 3600) timeStr = Math.floor(diff / 60) + '分钟前';
        else if (diff < 86400) timeStr = Math.floor(diff / 3600) + '小时前';
        else timeStr = d.toLocaleDateString();
    }

    let replyHtml = '';
    if (c.parent_id && parentMap && parentMap[c.parent_id]) {
        const parent = parentMap[c.parent_id];
        replyHtml = `<div class="comment-reply-to">回复 <a href="/users/${escapeHtml(parent.user_id)}" class="Username">${sanitizeUsernameHtml(parent.user_name || '匿名')}${getUserPrefixBadge(parent.user_id)}</a></div>`;
    }

    const replyBtn = isReply ? '' : `<button class="comment-reply-btn" data-comment-id="${c.id || ''}" data-user-name="${escapeHtml(c.user_name || '匿名')}"><i class="fa fa-reply"></i> 回复</button>`;
    const deleteBtn = (typeof UserId !== 'undefined' && UserId && c.user_id === UserId) ? `<button class="comment-delete-btn" onclick="deleteComment('${c.id || ''}')" title="删除"><i class="fa fa-trash-o"></i></button>` : '';

    return `
<div class="comment-item ${isReply ? 'comment-item-reply' : ''}" data-comment-id="${c.id || ''}">
    <a href="/users/${escapeHtml(c.user_id)}" class="comment-avatar">
        <img src="${escapeHtml(c.user_avatar || '')}" alt="" />
    </a>
    <div class="comment-body">
        <div class="comment-header">
            <a href="/users/${escapeHtml(c.user_id)}" class="comment-author Username">${sanitizeUsernameHtml(c.user_name || '匿名')}${getUserPrefixBadge(c.user_id)}</a>
            <span class="comment-time">${timeStr}</span>
        </div>
        ${replyHtml}
        <div class="comment-text">${escapeHtml(c.content || '')}</div>
        <div class="comment-footer">
            <span class="comment-like">
                <i class="fa fa-thumbs-o-up"></i> ${c.likes || 0}
            </span>
            ${replyBtn}
            ${deleteBtn}
        </div>
    </div>
</div>`;
}

function submitComment() {
    if (!__currentPostId) return;
    if (!UserId) {
        window.location.href = '/login';
        return;
    }
    const input = document.getElementById('comment-input');
    if (!input) return;
    const content = input.value.trim();
    if (!content) return;

    const sendBtn = document.querySelector('.comment-send-btn');
    if (sendBtn) { sendBtn.disabled = true; sendBtn.textContent = '发送中'; }

    const parentId = __commentReplyTarget;
    fetch(`/api/posts/${__currentPostId}/comments/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: content, parent_id: parentId })
    })
        .then(res => res.json())
        .then(data => {
            if (data.success && data.comment) {
                input.value = '';
                __clearCommentReply();
                const list = document.getElementById('comment-list');
                if (list) {
                    const empty = list.querySelector('.comment-empty');
                    if (empty) empty.remove();
                    if (parentId) {
                        const parentItem = list.querySelector(`[data-comment-id="${parentId}"]`);
                        if (parentItem) {
                            const repliesContainer = parentItem.querySelector('.comment-replies');
                            if (repliesContainer) {
                                const toggleBtn = repliesContainer.querySelector('.comment-replies-toggle');
                                if (toggleBtn) {
                                    toggleBtn.insertAdjacentHTML('beforebegin', renderComment(data.comment, {}, true));
                                } else {
                                    repliesContainer.insertAdjacentHTML('beforeend', renderComment(data.comment, {}, true));
                                }
                            } else {
                                const replies = document.createElement('div');
                                replies.className = 'comment-replies';
                                replies.innerHTML = renderComment(data.comment, {}, true);
                                parentItem.insertAdjacentElement('afterend', replies);
                            }
                        }
                    } else {
                        list.insertAdjacentHTML('beforeend', renderComment(data.comment, {}));
                    }
                    list.scrollTop = list.scrollHeight;
                }
            } else {
                alert(data.message || '评论失败');
            }
        })
        .catch(() => { alert('网络错误'); })
        .finally(() => {
            if (sendBtn) { sendBtn.disabled = false; sendBtn.textContent = '发送'; }
        });
}


// ==================== 发布帖子 ====================

let __selectedCategory = 'general';

function initPostCreatePage() {
    const editor = document.getElementById('post-content-editor');
    if (!editor) return;

    const chips = document.querySelectorAll('#form-category-select .category-chip');
    chips.forEach(chip => {
        chip.addEventListener('click', function() {
            chips.forEach(c => c.classList.remove('active'));
            this.classList.add('active');
            __selectedCategory = this.dataset.value;
        });
    });
}

function insertFormat(type) {
    const editor = document.getElementById('post-content-editor');
    if (!editor) return;
    editor.focus();

    const selection = window.getSelection();
    if (!selection.rangeCount) return;
    const range = selection.getRangeAt(0);
    const selectedText = range.toString() || '输入内容';

    let html = '';
    switch (type) {
        case 'b': html = `<strong>${selectedText}</strong>`; break;
        case 'i': html = `<em>${selectedText}</em>`; break;
        case 'u': html = `<u>${selectedText}</u>`; break;
        case 's': html = `<del>${selectedText}</del>`; break;
        case 'h2': html = `<h2 style="font-size:22px;margin:16px 0 8px;">${selectedText}</h2>`; break;
        case 'quote': html = `<blockquote style="border-left:3px solid var(--color-primary);padding-left:12px;color:var(--color-text-secondary);margin:8px 0;">${selectedText}</blockquote>`; break;
        case 'code': html = `<code style="background:var(--color-bg-icon);padding:2px 6px;border-radius:4px;font-family:monospace;">${selectedText}</code>`; break;
        case 'ul': html = `<ul style="margin:8px 0;padding-left:20px;"><li>${selectedText}</li><li>列表项2</li></ul>`; break;
        case 'ol': html = `<ol style="margin:8px 0;padding-left:20px;"><li>${selectedText}</li><li>列表项2</li></ol>`; break;
        case 'link':
            const url = prompt('请输入链接地址:', 'https://');
            if (url) html = `<a href="${escapeHtml(url)}" target="_blank" style="color:var(--color-primary);">${selectedText}</a>`;
            else return;
            break;
        case 'image':
            const imgUrl = prompt('请输入图片地址:', 'https://');
            if (imgUrl) html = `<img src="${escapeHtml(imgUrl)}" alt="" style="max-width:100%;border-radius:8px;margin:8px 0;" />`;
            else return;
            break;
        case 'color':
            html = `<span style="color:var(--color-primary);">${selectedText}</span>`;
            break;
        case 'center':
            html = `<div style="text-align:center;">${selectedText}</div>`;
            break;
        default: return;
    }

    range.deleteContents();
    const temp = document.createElement('div');
    temp.innerHTML = html;
    const frag = document.createDocumentFragment();
    let lastNode = null;
    while (temp.firstChild) {
        lastNode = frag.appendChild(temp.firstChild);
    }
    range.insertNode(frag);
    if (lastNode) {
        range.setStartAfter(lastNode);
        range.collapse(true);
        selection.removeAllRanges();
        selection.addRange(range);
    }
}

function submitPost() {
    if (!UserId) {
        window.location.href = '/login';
        return;
    }
    const titleInput = document.getElementById('post-title-input');
    const editor = document.getElementById('post-content-editor');
    if (!titleInput || !editor) return;

    const title = titleInput.value.trim();
    const content = editor.innerHTML.trim();

    if (!title) { alert('请输入标题'); return; }
    if (title.length > 100) { alert('标题过长（最多100字）'); return; }
    if (!content || content === '<br>') { alert('请输入内容'); return; }

    const btn = document.getElementById('post-submit-btn');
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa fa-spinner fa-spin"></i> 发布中'; }

    fetch('/api/posts/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            title: title,
            content: content,
            category: __selectedCategory
        })
    })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                alert('发布成功');
                window.location.href = `/post/${data.id}`;
            } else {
                alert(data.message || '发布失败');
            }
        })
        .catch(() => { alert('网络错误，发布失败'); })
        .finally(() => {
            if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa fa-paper-plane"></i> 发布'; }
        });
}


// ==================== Action 扩展 ====================

function initHomePage() {
    const list = document.getElementById('home-post-list');
    if (!list) return;
    loadHomePosts();
}

let __homePostsCache = null;

function loadHomePosts(forceRefresh) {
    const list = document.getElementById('home-post-list');
    if (!list) return;

    if (!forceRefresh && __homePostsCache) {
        let html = '';
        __homePostsCache.forEach(post => {
            html += renderPostCard(post);
        });
        list.innerHTML = html;
        return;
    }

    const btn = document.getElementById('home-refresh-btn');
    if (btn) {
        btn.disabled = true;
        const icon = btn.querySelector('.fa-refresh');
        if (icon) icon.classList.add('fa-spin');
    }

    fetch('/api/posts/random')
        .then(res => res.json())
        .then(data => {
            if (!data.success || !data.posts) {
                list.innerHTML = '<div class="forum-empty">加载失败</div>';
                return;
            }
            const posts = data.posts;
            if (posts.length === 0) {
                list.innerHTML = '<div class="forum-empty">还没有帖子，快来发第一篇吧~</div>';
                return;
            }

            __homePostsCache = posts;
            let html = '';
            posts.forEach(post => {
                html += renderPostCard(post);
            });
            list.innerHTML = html;
        })
        .catch(() => {
            list.innerHTML = '<div class="forum-empty">加载失败</div>';
        })
        .finally(() => {
            if (btn) {
                btn.disabled = false;
                const icon = btn.querySelector('.fa-refresh');
                if (icon) icon.classList.remove('fa-spin');
            }
        });
}

function refreshHomePosts() {
    __homePostsCache = null;
    loadHomePosts(true);
}

function initForumPages() {
    initHomePage();
    initForumPage();
    initPostDetailPage();
    initPostCreatePage();
    initSearchPage();
}

loadUserInfo().then(() => {
    loadGetHtml().then(() => {
        initAuthPage();
        initMouseLinuxPage();
        initUserProfilePage();
        initForumPages();
        initLive2DPage();
        Action()
    });
});

let __live2dApp = null;
let __live2dModel = null;
let __live2dCanvas = null;

function updateLive2DProgress(text, percent) {
    const fillEl = document.getElementById('live2d-progress-fill');
    const textEl = document.getElementById('live2d-progress-text');
    const percentEl = document.getElementById('live2d-progress-percent');
    if (fillEl) fillEl.style.width = percent + '%';
    if (textEl) textEl.textContent = text;
    if (percentEl) percentEl.textContent = percent + '%';
}

function initLive2DPage() {
    const canvas = document.getElementById('live2d-canvas');
    if (!canvas) return;

    __live2dCanvas = canvas;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', startLive2DLoading);
    } else {
        startLive2DLoading();
    }
}

function startLive2DLoading() {
    updateLive2DProgress('加载依赖库...', 0);
    loadLive2DScripts();
}

function loadLive2DScripts() {
    const scripts = [
        { name: 'JSZip', src: 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js' },
        { name: 'Live2D Core', src: 'https://assets.crazying-dev.top/text/one/Live2D/live2dcubismcore.min.js' },
        { name: 'Live2D Cubism 2', src: 'https://assets.crazying-dev.top/text/one/Live2D/live2d.min.js' },
        { name: 'PIXI.js', src: 'https://assets.crazying-dev.top/text/one/Live2D/pixi.min.js' }
    ];

    let loaded = 0;
    const total = scripts.length + 1;
    let hasError = false;

    function loadNext() {
        if (loaded >= scripts.length) {
            if (typeof PIXI !== 'undefined') {
                window.PIXI = PIXI;
            }
            const displayScript = document.createElement('script');
            displayScript.src = 'https://assets.crazying-dev.top/text/one/Live2D/pixi-live2d-display.min.js';
            displayScript.onload = () => {
                loaded++;
                updateLive2DProgress('加载Live2D Display...', Math.round(10 + (loaded / total) * 25));
                setTimeout(() => {
                    const hasPIXI = typeof PIXI !== 'undefined';
                    const hasCore = typeof Live2DCubismCore !== 'undefined';
                    const hasLive2DModel = hasPIXI && PIXI.live2d && typeof PIXI.live2d.Live2DModel !== 'undefined';

                    console.log('PIXI:', hasPIXI, 'Core:', hasCore, 'Live2DModel:', hasLive2DModel);

                    if (hasPIXI && hasLive2DModel) {
                        updateLive2DProgress('下载模型文件...', 35);
                        loadLPKModel('https://assets.crazying-dev.top/text/one/Live2D/HEI.lpk');
                    } else {
                        updateLive2DProgress('依赖库加载失败', 0);
                        setTimeout(() => showLive2DError(), 1000);
                    }
                }, 300);
            };
            displayScript.onerror = () => {
                if (hasError) return;
                hasError = true;
                console.error('Failed to load Live2D Display');
                updateLive2DProgress('Live2D Display加载失败', 0);
                setTimeout(() => showLive2DError(), 1000);
            };
            displayScript.timeout = 15000;
            document.head.appendChild(displayScript);
            return;
        }

        const scriptInfo = scripts[loaded];
        const script = document.createElement('script');
        script.src = scriptInfo.src;
        script.onload = () => {
            if (hasError) return;
            loaded++;
            const progress = Math.round(10 + (loaded / total) * 25);
            updateLive2DProgress(`加载${scriptInfo.name}...`, progress);
            loadNext();
        };
        script.onerror = () => {
            if (hasError) return;
            hasError = true;
            console.error(`Failed to load ${scriptInfo.name} from ${scriptInfo.src}`);
            updateLive2DProgress(`${scriptInfo.name}加载失败`, 0);
            setTimeout(() => showLive2DError(), 1000);
        };
        script.timeout = 15000;
        document.head.appendChild(script);
    }

    loadNext();
}

function loadScriptSet(setIndex, scriptSets) {
    if (setIndex >= scriptSets.length) {
        updateLive2DProgress('依赖库加载失败', 0);
        setTimeout(() => showLive2DError(), 1000);
        return;
    }

    const scripts = scriptSets[setIndex];
    let loaded = 0;
    const total = scripts.length;
    let hasError = false;

    scripts.forEach(scriptInfo => {
        const script = document.createElement('script');
        script.src = scriptInfo.src;
        script.onload = () => {
            if (hasError) return;
            loaded++;
            const progress = Math.round(10 + (loaded / total) * 25);
            updateLive2DProgress(`加载${scriptInfo.name}...`, progress);
            if (loaded === total) {
                setTimeout(() => {
                    const hasPIXI = typeof PIXI !== 'undefined';
                    const hasLive2DModel = typeof Live2DModel !== 'undefined';
                    const hasCore = typeof Live2DCubismCore !== 'undefined' || typeof cubism !== 'undefined';

                    console.log('PIXI:', hasPIXI, 'Live2DModel:', hasLive2DModel, 'Core:', hasCore);

                    const hasLive2DModelPixi = typeof PIXI !== 'undefined' && PIXI.live2d && typeof PIXI.live2d.Live2DModel !== 'undefined';

                    if (hasPIXI && (hasLive2DModel || hasLive2DModelPixi || hasCore)) {
                        updateLive2DProgress('下载模型文件...', 35);
                        loadLPKModel('https://assets.crazying-dev.top/text/one/Live2D/HEI.lpk');
                    } else {
                        updateLive2DProgress('切换备用源...', 0);
                        loadScriptSet(setIndex + 1, scriptSets);
                    }
                }, 300);
            }
        };
        script.onerror = () => {
            if (hasError) return;
            hasError = true;
            console.error(`Failed to load ${scriptInfo.name} from ${scriptInfo.src}`);
            updateLive2DProgress('切换备用源...', 0);
            loadScriptSet(setIndex + 1, scriptSets);
        };
        script.timeout = 10000;
        document.head.appendChild(script);
    });
}

function md5Hash(str) {
    const rotateLeft = (value, shift) => (value << shift) | (value >>> (32 - shift));
    
    const addUnsigned = (x, y) => {
        const lsw = (x & 0xFFFF) + (y & 0xFFFF);
        const msw = (x >> 16) + (y >> 16) + (lsw >> 16);
        return (msw << 16) | (lsw & 0xFFFF);
    };
    
    const md5Round = (a, b, c, d, x, s, ac) => {
        const f = (b & c) | (~b & d);
        return addUnsigned(rotateLeft(addUnsigned(addUnsigned(a, f), addUnsigned(x, ac)), s), b);
    };
    
    const md5Round2 = (a, b, c, d, x, s, ac) => {
        const f = (b & d) | (c & ~d);
        return addUnsigned(rotateLeft(addUnsigned(addUnsigned(a, f), addUnsigned(x, ac)), s), b);
    };
    
    const md5Round3 = (a, b, c, d, x, s, ac) => {
        const f = b ^ c ^ d;
        return addUnsigned(rotateLeft(addUnsigned(addUnsigned(a, f), addUnsigned(x, ac)), s), b);
    };
    
    const md5Round4 = (a, b, c, d, x, s, ac) => {
        const f = c ^ (b | ~d);
        return addUnsigned(rotateLeft(addUnsigned(addUnsigned(a, f), addUnsigned(x, ac)), s), b);
    };
    
    const state = [0x67452301, 0xEFCDAB89, 0x98BADCFE, 0x10325476];
    const constants = [
        0xD76AA478, 0xE8C7B756, 0x242070DB, 0xC1BDCEEE,
        0xF57C0FAF, 0x4787C62A, 0xA8304613, 0xFD469501,
        0x698098D8, 0x8B44F7AF, 0xFFFF5BB1, 0x895CD7BE,
        0x6B901122, 0xFD987193, 0xA679438E, 0x49B40821,
        0xF61E2562, 0xC040B340, 0x265E5A51, 0xE9B6C7AA,
        0xD62F105D, 0x02441453, 0xD8A1E681, 0xE7D3FBC8,
        0x21E1CDE6, 0xC33707D6, 0xF4D50D87, 0x455A14ED,
        0xA9E3E905, 0xFCEFA3F8, 0x676F02D9, 0x8D2A4C8A,
        0xFFFA3942, 0x8771F681, 0x6D9D6122, 0xFDE5380C,
        0xA4BEEA44, 0x4BDECFA9, 0xF6BB4B60, 0xBEBFBC70,
        0x289B7EC6, 0xEAA127FA, 0xD4EF3085, 0x04881D05,
        0xD9D4D039, 0xE6DB99E5, 0x1FA27CF8, 0xC4AC5665,
        0xF4292244, 0x432AFF97, 0xAB9423A7, 0xFC93A039,
        0x655B59C3, 0x8F0CCC92, 0xFFEFF47D, 0x85845DD1,
        0x6FA87E4F, 0xFE2CE6E0, 0xA3014314, 0x4E0811A1,
        0xF7537E82, 0xBD3AF235, 0x2AD7D2BB, 0xEB86D391
    ];
    
    const shifts = [
        7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
        5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
        4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
        6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21
    ];
    
    const input = [];
    const inputLen = str.length * 8;
    
    for (let i = 0; i < str.length; i++) {
        input[i >> 2] |= str.charCodeAt(i) << ((i % 4) * 8);
    }
    
    input[str.length >> 2] |= 0x80 << ((str.length % 4) * 8);
    input[(((str.length + 8) >>> 6) << 4) + 14] = inputLen;
    
    for (let i = 0; i < input.length; i += 16) {
        const [aa, bb, cc, dd] = state;
        
        let a = aa, b = bb, c = cc, d = dd;
        
        for (let j = 0; j < 16; j++) {
            a = md5Round(a, b, c, d, input[i + j], shifts[j], constants[j]);
            [a, b, c, d] = [d, a, b, c];
        }
        
        for (let j = 16; j < 32; j++) {
            a = md5Round2(a, b, c, d, input[i + ((j * 5 + 1) % 16)], shifts[j], constants[j]);
            [a, b, c, d] = [d, a, b, c];
        }
        
        for (let j = 32; j < 48; j++) {
            a = md5Round3(a, b, c, d, input[i + ((j * 3 + 5) % 16)], shifts[j], constants[j]);
            [a, b, c, d] = [d, a, b, c];
        }
        
        for (let j = 48; j < 64; j++) {
            a = md5Round4(a, b, c, d, input[i + (j * 7 % 16)], shifts[j], constants[j]);
            [a, b, c, d] = [d, a, b, c];
        }
        
        state[0] = addUnsigned(state[0], a);
        state[1] = addUnsigned(state[1], b);
        state[2] = addUnsigned(state[2], c);
        state[3] = addUnsigned(state[3], d);
    }
    
    let result = '';
    for (let i = 0; i < 4; i++) {
        const val = state[i];
        for (let j = 0; j < 4; j++) {
            const byte = (val >> (j * 8)) & 0xFF;
            result += byte.toString(16).padStart(2, '0');
        }
    }
    
    return Promise.resolve(result);
}

function lpkGenKey(str) {
    let ret = 0;
    for (let i = 0; i < str.length; i++) {
        ret = (ret * 31 + str.charCodeAt(i)) & 0xffffffff;
    }
    if (ret & 0x80000000) {
        ret = ret | 0xffffffff00000000;
    }
    return ret;
}

function lpkDecrypt(key, data) {
    const ret = new Uint8Array(data.length);
    const slices = Math.ceil(data.length / 1024);

    for (let s = 0; s < slices; s++) {
        const start = s * 1024;
        const end = Math.min(start + 1024, data.length);
        let tmpKey = key >>> 0;

        for (let i = start; i < end; i++) {
            tmpKey = (2531011 + 214013 * tmpKey) >>> 16;
            tmpKey = tmpKey & 0xffff;
            ret[i] = (tmpKey & 0xff) ^ data[i];
        }
    }

    return ret;
}

function isEncryptedFilename(s) {
    return /^[0-9a-f]{32}\.bin3?$/.test(s);
}

function guessFileType(data) {
    const header = new Uint8Array(data.slice(0, 4));
    if (header[0] === 0x89 && header[1] === 0x50 && header[2] === 0x4e && header[3] === 0x47) {
        return { ext: 'png', mime: 'image/png' };
    }
    if (header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) {
        return { ext: 'jpg', mime: 'image/jpeg' };
    }
    if (header[0] === 0x4d && header[1] === 0x4f && header[2] === 0x43 && header[3] === 0x33) {
        return { ext: 'moc3', mime: 'application/octet-stream' };
    }
    if (header[0] === 0x6d && header[1] === 0x6f && header[2] === 0x63) {
        return { ext: 'moc', mime: 'application/octet-stream' };
    }
    try {
        const str = new TextDecoder('utf-8').decode(data.slice(0, 100));
        JSON.parse(str);
        return { ext: 'json', mime: 'application/json' };
    } catch (e) {}
    return { ext: 'bin', mime: 'application/octet-stream' };
}

function loadLPKModel(url) {
    fetch(url)
        .then(response => {
            if (!response.ok) throw new Error('Network response was not ok');
            const total = response.headers.get('content-length');
            return new Promise((resolve, reject) => {
                const reader = response.body.getReader();
                let received = 0;
                const chunks = [];

                reader.read().then(function processChunk({ done, value }) {
                    if (done) {
                        const totalLen = chunks.reduce((acc, chunk) => acc + chunk.length, 0);
                        const result = new Uint8Array(totalLen);
                        let offset = 0;
                        for (const chunk of chunks) {
                            result.set(chunk, offset);
                            offset += chunk.length;
                        }
                        resolve(result.buffer);
                        return;
                    }

                    received += value.length;
                    chunks.push(value);
                    if (total) {
                        const percent = Math.round(35 + (received / total) * 25);
                        updateLive2DProgress('下载模型文件...', Math.min(percent, 55));
                    }

                    reader.read().then(processChunk);
                }).catch(reject);
            });
        })
        .then(buffer => {
            updateLive2DProgress('解压中...', 58);
            return JSZip.loadAsync(buffer);
        })
        .then(zip => {
            updateLive2DProgress('解密模型文件...', 60);
            return decryptLPK(zip);
        })
        .then(data => {
            updateLive2DProgress('提取模型资源...', 75);
            return extractDecryptedResources(data);
        })
        .then(resources => {
            updateLive2DProgress('初始化渲染引擎...', 80);
            return initLive2DWithPIXI(resources);
        })
        .catch(err => {
            console.error('LPK load error:', err);
            showLive2DError();
        });
}

function decryptLPK(zip) {
    return md5Hash('config.mlve').then(configHash => {
        const zipFiles = Object.keys(zip.files);
        let configFilename = null;

        console.log('MD5("config.mlve"):', configHash);
        console.log('LPK files:', zipFiles);

        const hashedConfig = configHash + '.bin3';
        const hashedConfigNoExt = configHash;

        if (zipFiles.includes(hashedConfig)) {
            configFilename = hashedConfig;
        } else if (zipFiles.includes(hashedConfigNoExt)) {
            configFilename = hashedConfigNoExt;
        } else if (zipFiles.includes('config.mlve')) {
            configFilename = 'config.mlve';
        } else {
            const jsonFile = zipFiles.find(f => f.endsWith('.model3.json'));
            if (jsonFile) {
                console.log('Found model3.json directly:', jsonFile);
                return extractPlainLPK(zip, { list: [{ costume: [{ path: jsonFile }] }] });
            }
        }

        if (!configFilename) {
            throw new Error('config.mlve not found in LPK');
        }

        return zip.file(configFilename).async('uint8array').then(configData => {
            let configJson;
            let mlveConfig;

            try {
                configJson = new TextDecoder('utf-8').decode(configData);
                mlveConfig = JSON.parse(configJson);
            } catch (e) {
                throw new Error('Failed to parse config.mlve');
            }

            const lpkType = mlveConfig.type || 'STD2_0';
            const lpkId = mlveConfig.id || '';
            const encrypt = mlveConfig.encrypt !== 'false';

            console.log('LPK type:', lpkType, 'id:', lpkId, 'encrypt:', encrypt);

            if (!encrypt) {
                return extractPlainLPK(zip, mlveConfig);
            }

            return decryptEncryptedLPK(zip, mlveConfig, lpkType, lpkId);
        });
    });
}

function extractPlainLPK(zip, mlveConfig) {
    const files = Object.keys(zip.files);
    const modelFile = files.find(f => f.endsWith('.model3.json'));

    if (!modelFile) {
        throw new Error('Model JSON file not found in LPK');
    }

    const modelPath = modelFile.substring(0, modelFile.lastIndexOf('/') + 1);

    return zip.file(modelFile).async('text').then(jsonStr => {
        const settings = JSON.parse(jsonStr);
        return Promise.resolve({ zip, settings, modelPath, decryptedFiles: null });
    });
}

function decryptEncryptedLPK(zip, mlveConfig, lpkType, lpkId) {
    const charaList = mlveConfig.list || [];
    if (charaList.length === 0) {
        throw new Error('No character found in LPK config');
    }

    const chara = charaList[0];
    const costumes = chara.costume || [];
    if (costumes.length === 0) {
        throw new Error('No costume found in LPK config');
    }

    const costume = costumes[0];
    const modelJsonPath = costume.path;

    if (!modelJsonPath) {
        throw new Error('No model path found in costume');
    }

    const decryptedFiles = {};

    function decryptFile(filename) {
        if (decryptedFiles[filename]) {
            return Promise.resolve(decryptedFiles[filename]);
        }

        const zipFiles = Object.keys(zip.files);
        let actualFilename = filename;

        if (!zipFiles.includes(filename)) {
            return md5Hash(filename).then(hash => {
                const hashedName = hash + '.bin3';
                if (zipFiles.includes(hashedName)) {
                    actualFilename = hashedName;
                } else if (zipFiles.includes(hash)) {
                    actualFilename = hash;
                } else {
                    return null;
                }
                return doDecrypt(filename, actualFilename);
            });
        }

        return doDecrypt(filename, actualFilename);
    }

    function doDecrypt(originalName, zipName) {
        return zip.file(zipName).async('uint8array').then(data => {
            let key;
            if (lpkType === 'STM_1_0') {
                key = lpkGenKey(lpkId + (mlveConfig.fileId || '') + originalName + (mlveConfig.metaData || ''));
            } else {
                key = lpkGenKey(lpkId + originalName);
            }

            const decrypted = lpkDecrypt(key, data);
            decryptedFiles[originalName] = decrypted;
            return decrypted;
        });
    }

    function collectFilesFromJson(obj, fileSet) {
        if (typeof obj === 'string') {
            if (isEncryptedFilename(obj)) {
                fileSet.add(obj);
            }
        } else if (Array.isArray(obj)) {
            obj.forEach(item => collectFilesFromJson(item, fileSet));
        } else if (obj && typeof obj === 'object') {
            Object.values(obj).forEach(val => collectFilesFromJson(val, fileSet));
        }
    }

    function findModelPath(settings) {
        const refs = settings.FileReferences || settings.fileReferences || {};
        const mocFile = refs.Moc || refs.moc || '';
        if (mocFile) {
            const parts = mocFile.split('/');
            if (parts.length > 1) {
                return parts.slice(0, -1).join('/') + '/';
            }
        }
        return '';
    }

    return decryptFile(modelJsonPath).then(modelData => {
        let settings;
        try {
            const jsonStr = new TextDecoder('utf-8').decode(modelData);
            settings = JSON.parse(jsonStr);
        } catch (e) {
            throw new Error('Failed to parse decrypted model JSON');
        }

        updateLive2DProgress('解密模型资源...', 65);

        const fileSet = new Set();
        collectFilesFromJson(settings, fileSet);

        const fileList = Array.from(fileSet);
        const totalFiles = fileList.length;
        let decryptCount = 0;

        const decryptNext = () => {
            if (decryptCount >= totalFiles) {
                const modelPath = findModelPath(settings);

                const renamedFiles = {};
                let renameIdx = 0;
                Object.keys(decryptedFiles).forEach(encName => {
                    const data = decryptedFiles[encName];
                    const fileType = guessFileType(data);

                    let realName = encName;
                    if (isEncryptedFilename(encName)) {
                        realName = 'file_' + renameIdx + '.' + fileType.ext;
                        renameIdx++;
                    }
                    renamedFiles[realName] = { data, type: fileType, encName };
                });

                return { settings, decryptedFiles, renamedFiles, modelPath };
            }

            const fileName = fileList[decryptCount];
            return decryptFile(fileName).then(() => {
                decryptCount++;
                const percent = Math.round(65 + (decryptCount / totalFiles) * 10);
                updateLive2DProgress('解密模型资源...', Math.min(percent, 75));
                return decryptNext();
            });
        };

        return decryptNext();
    });
}

function extractDecryptedResources(data) {
    if (data.zip && !data.decryptedFiles) {
        return extractPlainResources(data);
    }

    return extractDecryptedResourcesInternal(data);
}

function extractPlainResources(data) {
    const { zip, settings, modelPath } = data;

    updateLive2DProgress('读取模型配置...', 76);

    const blobUrls = {};
    const allFiles = new Set();

    const addFile = (path) => {
        if (path && typeof path === 'string') {
            allFiles.add(modelPath + path);
        }
    };

    const addFiles = (arr) => {
        if (Array.isArray(arr)) {
            arr.forEach(f => addFile(f));
        }
    };

    const refs = settings.FileReferences || settings.fileReferences || {};
    addFile(refs.Moc || refs.moc);
    addFile(refs.Physics || refs.physics);
    addFile(refs.Pose || refs.pose);
    addFile(refs.DisplayInfo || refs.displayInfo);
    addFiles(refs.Textures || refs.textures);

    const motions = refs.Motions || refs.motions || {};
    Object.values(motions).forEach(motionList => {
        if (Array.isArray(motionList)) {
            motionList.forEach(m => {
                if (m.File || m.file) addFile(m.File || m.file);
            });
        }
    });

    const expressions = refs.Expressions || refs.expressions || [];
    expressions.forEach(e => {
        if (e.File || e.file) addFile(e.File || e.file);
    });

    const fileList = Array.from(allFiles);
    const totalFiles = fileList.length;
    let loaded = 0;

    const loadFile = (filePath) => {
        const file = zip.file(filePath);
        if (!file) return Promise.resolve();

        const relativePath = filePath.substring(modelPath.length);

        return file.async('blob').then(blob => {
            blobUrls[relativePath] = URL.createObjectURL(blob);
            loaded++;
            const percent = Math.round(76 + (loaded / totalFiles) * 4);
            updateLive2DProgress('提取模型资源...', Math.min(percent, 80));
        });
    };

    return Promise.all(fileList.map(loadFile)).then(() => {
        const newSettings = JSON.parse(JSON.stringify(settings));

        const replacePath = (obj, key) => {
            if (obj[key] && typeof obj[key] === 'string') {
                if (blobUrls[obj[key]]) {
                    obj[key] = blobUrls[obj[key]];
                }
            }
        };

        const replacePaths = (obj, key) => {
            if (obj[key] && Array.isArray(obj[key])) {
                obj[key] = obj[key].map(p => blobUrls[p] || p);
            }
        };

        const newRefs = newSettings.FileReferences || newSettings.fileReferences || {};
        replacePath(newRefs, 'Moc');
        replacePath(newRefs, 'moc');
        replacePath(newRefs, 'Physics');
        replacePath(newRefs, 'physics');
        replacePath(newRefs, 'Pose');
        replacePath(newRefs, 'pose');
        replacePaths(newRefs, 'Textures');
        replacePaths(newRefs, 'textures');

        if (newRefs.Motions) {
            Object.keys(newRefs.Motions).forEach(group => {
                newRefs.Motions[group] = newRefs.Motions[group].map(m => {
                    if (m.File && blobUrls[m.File]) {
                        return { ...m, File: blobUrls[m.File] };
                    }
                    return m;
                });
            });
        }

        if (newRefs.Expressions) {
            newRefs.Expressions = newRefs.Expressions.map(e => {
                if (e.File && blobUrls[e.File]) {
                    return { ...e, File: blobUrls[e.File] };
                }
                return e;
            });
        }

        const modelJsonStr = JSON.stringify(newSettings);
        const modelBlob = new Blob([modelJsonStr], { type: 'application/json' });
        const modelUrl = URL.createObjectURL(modelBlob);

        return { modelUrl, settings: newSettings, blobUrls };
    });
}

function extractDecryptedResourcesInternal(data) {
    const { settings, decryptedFiles, renamedFiles } = data;

    updateLive2DProgress('处理解密资源...', 76);

    const dataUrls = {};
    const nameMapping = {};

    Object.keys(renamedFiles).forEach(realName => {
        const { data: fileData, type, encName } = renamedFiles[realName];
        const base64 = arrayBufferToBase64(fileData);
        const dataUrl = `data:${type.mime};base64,${base64}`;
        dataUrls[realName] = dataUrl;
        nameMapping[encName] = realName;
    });

    const newSettings = JSON.parse(JSON.stringify(settings));

    function replaceEncryptedNames(obj) {
        if (typeof obj === 'string') {
            if (nameMapping[obj]) {
                return nameMapping[obj];
            }
            return obj;
        }
        if (Array.isArray(obj)) {
            return obj.map(replaceEncryptedNames);
        }
        if (obj && typeof obj === 'object') {
            const result = {};
            Object.keys(obj).forEach(key => {
                result[key] = replaceEncryptedNames(obj[key]);
            });
            return result;
        }
        return obj;
    }

    const replacedSettings = replaceEncryptedNames(newSettings);

    function replaceDataUrls(obj) {
        if (typeof obj === 'string') {
            if (dataUrls[obj]) {
                return dataUrls[obj];
            }
            return obj;
        }
        if (Array.isArray(obj)) {
            return obj.map(replaceDataUrls);
        }
        if (obj && typeof obj === 'object') {
            const result = {};
            Object.keys(obj).forEach(key => {
                result[key] = replaceDataUrls(obj[key]);
            });
            return result;
        }
        return obj;
    }

    const finalSettings = replaceDataUrls(replacedSettings);

    const modelJsonStr = JSON.stringify(finalSettings);
    const modelDataUrl = `data:application/json;base64,${btoa(unescape(encodeURIComponent(modelJsonStr)))}`;

    updateLive2DProgress('资源处理完成...', 79);

    return { modelUrl: modelDataUrl, settings: finalSettings, dataUrls };
}

function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

function initLive2DWithPIXI(data) {
    return new Promise((resolve, reject) => {
        try {
            const canvas = __live2dCanvas;
            const wrapper = document.getElementById('live2d-canvas-wrapper');
            const width = wrapper.clientWidth;
            const height = wrapper.clientHeight;

            updateLive2DProgress('创建PIXI应用...', 82);

            const app = new PIXI.Application({
                view: canvas,
                width: width,
                height: height,
                transparent: true,
                autoStart: true,
                antialias: true,
                resolution: window.devicePixelRatio || 1,
            });

            __live2dApp = app;

            updateLive2DProgress('加载Live2D模型...', 85);

            const modelOptions = {
                autoInteract: true,
            };

            const Live2DModelClass = typeof Live2DModel !== 'undefined' ? Live2DModel : PIXI.live2d.Live2DModel;
            Live2DModelClass.from(data.modelUrl, modelOptions)
                .then(model => {
                    updateLive2DProgress('调整模型位置...', 95);

                    const scale = Math.min(width / model.width, height / model.height) * 0.9;
                    model.scale.set(scale);
                    model.x = width / 2;
                    model.y = height / 2 + (model.height * scale * 0.1);
                    model.anchor.set(0.5, 0.5);

                    app.stage.addChild(model);
                    __live2dModel = model;

                    model.on('hit', (hitAreas) => {
                        if (hitAreas.includes('Body')) {
                            model.motion('tap_body');
                        } else if (hitAreas.includes('Head')) {
                            model.motion('tap_head');
                        }
                    });

                    canvas.addEventListener('mousemove', (e) => {
                        if (!__live2dModel) return;
                        const rect = canvas.getBoundingClientRect();
                        const x = (e.clientX - rect.left) / rect.width * width;
                        const y = (e.clientY - rect.top) / rect.height * height;
                        if (typeof __live2dModel.focus === 'function') {
                            __live2dModel.focus(x, y);
                        }
                    });

                    canvas.addEventListener('mousedown', (e) => {
                        if (!__live2dModel) return;
                        const rect = canvas.getBoundingClientRect();
                        const x = (e.clientX - rect.left) / rect.width * width;
                        const y = (e.clientY - rect.top) / rect.height * height;
                        if (typeof __live2dModel.tap === 'function') {
                            __live2dModel.tap(x, y);
                        }
                    });

                    updateLive2DProgress('准备完成...', 100);
                    setTimeout(() => {
                        const loadingEl = document.getElementById('live2d-loading');
                        if (loadingEl) loadingEl.style.display = 'none';
                    }, 300);

                    resolve(model);
                })
                .catch(err => {
                    console.error('Live2D model load error:', err);
                    reject(err);
                });

            window.addEventListener('resize', () => {
                if (!__live2dApp || !__live2dModel) return;
                const w = wrapper.clientWidth;
                const h = wrapper.clientHeight;
                app.renderer.resize(w, h);
                const s = Math.min(w / __live2dModel.width, h / __live2dModel.height) * 0.9;
                __live2dModel.scale.set(s);
                __live2dModel.x = w / 2;
                __live2dModel.y = h / 2 + (__live2dModel.height * s * 0.1);
            });

        } catch (e) {
            console.error('PIXI init error:', e);
            reject(e);
        }
    });
}

function live2dExpression(type) {
    if (!__live2dModel) return;

    const expressions = {
        'happy': 'f02',
        'sad': 'f03',
        'surprised': 'f04',
        'angry': 'f05'
    };

    const expression = expressions[type];
    if (expression) {
        __live2dModel.expression(expression);
    }
}

function showLive2DError() {
    const loadingEl = document.getElementById('live2d-loading');
    const errorEl = document.getElementById('live2d-error');
    if (loadingEl) loadingEl.style.display = 'none';
    if (errorEl) errorEl.style.display = 'flex';
}