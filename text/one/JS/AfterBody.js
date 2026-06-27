const footer = document.getElementById('footer')
const body = document.getElementById('body')
const WindowsCardWithCenterSreen = document.getElementById('WindowsCardWithCenterSreen')
const WindowsCardWithCenterSreenText = document.getElementById('WindowsCardWithCenterSreenText')

let timeControlEnabled = true
let currentTheme = 'day'
let timeCheckInterval = null

// 全局劫持原生 fetch，不改变外部调用语法
const originalFetch = window.fetch;

window.fetch = async function (resource, init) {
    try {
        // 优先执行原生 fetch
        return await originalFetch(resource, init);
    } catch (fetchError) {
        // fetch 网络失败（TLS 握手中断等底层错误），降级 XHR
        return new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            const url = resource instanceof Request ? resource.url : resource;
            const method = init?.method ?? "GET";

            xhr.open(method, url);

            // 复制 headers
            if (init?.headers) {
                const headers = new Headers(init.headers);
                headers.forEach((v, k) => xhr.setRequestHeader(k, v));
            }

            xhr.onload = () => {
                // 模拟标准 Response 对象，保证下游代码无需改动
                const response = new Response(xhr.responseText, {
                    status: xhr.status,
                    statusText: xhr.statusText,
                    headers: new Headers(xhr.getAllResponseHeaders())
                });
                resolve(response);
            };

            xhr.onerror = () => reject(fetchError);

            // 请求体处理
            let body = init?.body;
            xhr.send(body);
        });
    }
};

function getCookie(name) {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop().split(';').shift();
    return undefined;
}

let UserId = getCookie("UserId")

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
    document.getElementById('user-name').innerText = UserName;
    document.getElementById('UserInfo').href = `/users/${UserID}`
}

function ShowOrhidenWindowsCardWithCenterSreen(A){
    if (A===0){
        WindowsCardWithCenterSreen.classList.remove('active');
    }else {
        WindowsCardWithCenterSreen.classList.add('active');

    }
}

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
    <div style="font-size:12px;letter-spacing:3px;color:var(--text2,#96A9A7);margin-bottom:8px;">Easter Egg #${Easter_Egg_ID}</div>
    <div id="Easter-Egg-Name" style="font-size:22px;color:#2E4659;letter-spacing:2px;margin-bottom:16px;">${Easter_Egg_Name}</div>
    <div style="width:40px;height:2px;background:linear-gradient(90deg,transparent,#6A8C89,transparent);margin:0 auto 16px;"></div>
    <div id="Easter-Egg_Text" style="font-size:15px;line-height:1.8;color:#1A2423;">${Easter_Egg_Text}</div>
</div>
`)
        }
        )
}



if (UserId === undefined){
    console.log('UserId is undefined');
}else{
    UserINFO = UserInfoGet(UserId)
    SetUserInfoWithHeaderUserInfo(UserINFO[0], UserINFO[1], UserId)
}
loadGetHtml().then(() => {

})