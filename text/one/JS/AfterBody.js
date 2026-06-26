const footer = document.getElementById('footer')
const body = document.getElementById('body')

let timeControlEnabled = true
let currentTheme = 'day'
let timeCheckInterval = null

let UserId = cookieStore.get("UserId")

function loadGetHtml() {
    let baseUrl = window.location.href;
    if (baseUrl.endsWith('/')) {
        baseUrl = baseUrl.slice(0, -1);
    }
    if (baseUrl.endsWith('/#')) {
        baseUrl = baseUrl.slice(0, -2);
    }
    const targetUrl = baseUrl + '/GET';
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


document.getElementById('year').textContent = new Date().getFullYear();

if (body) {
    body.style.transition = 'background 0.5s ease, color 0.5s ease';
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
            body.style.background = "#D8E6E4"
            body.style.color = "#1A2423"
        }
        currentTheme = 'day';
    } else {
        if (body) {
            body.classList.add('night-mode');
            body.style.backgroundColor = "#325a64"
            body.style.color = "#E8EEED"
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

function DayorNightToTurnWithFooter(DOM){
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
DayorNightToTurnWithFooter(footer)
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
    document.getElementById('user-avter').innerHTML = `<img alt="UserAvaterDOM" src="${Useravater}">`
    document.getElementById('user-name').innerText = UserName;
    document.getElementById('UserInfo').href = `/users/${UserID}`
}


if (UserId === undefined){
    console.log('UserId is undefined');
}else{
    UserINFO = UserInfoGet(UserId)
    SetUserInfoWithHeaderUserInfo(UserINFO[0], UserINFO[1], UserId)
}
loadGetHtml().then(() => {

})

/* ===== WindowsCardWithCenterSreen 弹窗逻辑 ===== */
const WindowsCardWithCenterSreen = document.getElementById('WindowsCardWithCenterSreen');

/**
 * 显示弹窗
 * @param {Object} options - 弹窗配置
 * @param {string} options.title - 弹窗标题
 * @param {string} options.body - 弹窗内容（HTML字符串）
 * @param {Function} [options.onConfirm] - 点击确认按钮的回调
 * @param {Function} [options.onCancel] - 点击取消按钮的回调
 * @param {string} [options.confirmText='确认'] - 确认按钮文字
 * @param {string} [options.cancelText='取消'] - 取消按钮文字
 * @param {boolean} [options.showCancel=true] - 是否显示取消按钮
 * @param {boolean} [options.showConfirm=true] - 是否显示确认按钮
 * @param {boolean} [options.closeOnOverlay=true] - 点击遮罩层是否关闭弹窗
 */
function showWindowsCard(options = {}) {
    if (!WindowsCardWithCenterSreen) return;

    const title = options.title || '提示';
    const bodyContent = options.body || '';
    const confirmText = options.confirmText || '确认';
    const cancelText = options.cancelText || '取消';
    const showCancel = options.showCancel !== false;
    const showConfirm = options.showConfirm !== false;
    const closeOnOverlay = options.closeOnOverlay !== false;

    // 构建弹窗 DOM
    let footerHtml = '';
    if (showCancel || showConfirm) {
        footerHtml = '<div class="windows-card-footer">';
        if (showCancel) {
            footerHtml += '<button class="windows-card-btn windows-card-btn-cancel">' + cancelText + '</button>';
        }
        if (showConfirm) {
            footerHtml += '<button class="windows-card-btn windows-card-btn-confirm">' + confirmText + '</button>';
        }
        footerHtml += '</div>';
    }

    WindowsCardWithCenterSreen.innerHTML =
        '<div class="windows-card">' +
            '<div class="windows-card-header">' +
                '<span class="windows-card-title">' + title + '</span>' +
                '<button class="windows-card-close">&times;</button>' +
            '</div>' +
            '<div class="windows-card-body">' + bodyContent + '</div>' +
            footerHtml +
        '</div>';

    // 绑定关闭按钮
    const closeBtn = WindowsCardWithCenterSreen.querySelector('.windows-card-close');
    if (closeBtn) {
        closeBtn.addEventListener('click', function() {
            hideWindowsCard();
            if (typeof options.onCancel === 'function') options.onCancel();
        });
    }

    // 绑定取消按钮
    const cancelBtn = WindowsCardWithCenterSreen.querySelector('.windows-card-btn-cancel');
    if (cancelBtn) {
        cancelBtn.addEventListener('click', function() {
            hideWindowsCard();
            if (typeof options.onCancel === 'function') options.onCancel();
        });
    }

    // 绑定确认按钮
    const confirmBtn = WindowsCardWithCenterSreen.querySelector('.windows-card-btn-confirm');
    if (confirmBtn) {
        confirmBtn.addEventListener('click', function() {
            if (typeof options.onConfirm === 'function') options.onConfirm();
            hideWindowsCard();
        });
    }

    // 点击遮罩层关闭
    if (closeOnOverlay) {
        WindowsCardWithCenterSreen.addEventListener('click', function handler(e) {
            if (e.target === WindowsCardWithCenterSreen) {
                hideWindowsCard();
                if (typeof options.onCancel === 'function') options.onCancel();
                WindowsCardWithCenterSreen.removeEventListener('click', handler);
            }
        });
    }

    // 阻止弹窗卡片点击冒泡
    const card = WindowsCardWithCenterSreen.querySelector('.windows-card');
    if (card) {
        card.addEventListener('click', function(e) {
            e.stopPropagation();
        });
    }

    // 显示弹窗
    WindowsCardWithCenterSreen.classList.add('active');
}

/**
 * 关闭弹窗
 */
function hideWindowsCard() {
    if (!WindowsCardWithCenterSreen) return;
    WindowsCardWithCenterSreen.classList.remove('active');
}

/**
 * 设置弹窗内容（不触发显示/隐藏）
 * @param {string} html - 要设置的内容HTML
 */
function setWindowsCardContent(html) {
    if (!WindowsCardWithCenterSreen) return;
    const bodyEl = WindowsCardWithCenterSreen.querySelector('.windows-card-body');
    if (bodyEl) {
        bodyEl.innerHTML = html;
    }
}

// 暴露到全局供其他代码调用
window.WindowsCard = {
    show: showWindowsCard,
    hide: hideWindowsCard,
    setContent: setWindowsCardContent
};

console.log('%c妖精论坛弹窗系统', 'color: #579491; font-size: 16px; font-weight: bold;');
console.log('%c可用命令:', 'color: #6A8C89; font-weight: bold;');
console.log('  WindowsCard.show({ title, body, onConfirm, onCancel, ... }) - 显示弹窗');
console.log('  WindowsCard.hide() - 关闭弹窗');
console.log('  WindowsCard.setContent(html) - 设置弹窗内容');