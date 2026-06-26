const footer = document.getElementById('footer')
const body = document.getElementById('body')

let timeControlEnabled = true
let currentTheme = 'day'
let timeCheckInterval = null


function loadGetHtml() {
    let baseUrl = window.location.href;
    if (baseUrl.endsWith('/')) {
        baseUrl = baseUrl.slice(0, -1);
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
            const arr = Array.from(temp.childNodes);
            arr.forEach(node => {
                if(node.tagName === 'SCRIPT'){
                    let s = document.createElement('script');
                    Array.from(node.attributes).forEach(attr=>{
                        s.setAttribute(attr.name, attr.value);
                    });
                    s.textContent = node.textContent;
                    uiContainer.appendChild(s);
                }else{
                    uiContainer.appendChild(node);
                }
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
if (footer) {
    footer.style.transition = 'color 0.5s ease';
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
        if (footer) {
            footer.style.color = "#1A2423"
        }
        currentTheme = 'day';
    } else {
        if (body) {
            body.classList.add('night-mode');
            body.style.backgroundColor = "#325a64"
            body.style.color = "#E8EEED"
        }
        if (footer) {
            footer.style.color = "#E8EEED"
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
    const themeDay = document.getElementById('themeDay');
    const themeNight = document.getElementById('themeNight');
    const themeDefault = document.getElementById('themeDefault');

    if (!settingBtn || !settingDropdown) return;

    function updateCheckboxState() {
        if (!timeControlEnabled) {
            if (currentTheme === 'day') {
                themeDay.checked = true;
                themeNight.checked = false;
                themeDefault.checked = false;
            } else {
                themeDay.checked = false;
                themeNight.checked = true;
                themeDefault.checked = false;
            }
        } else {
            themeDay.checked = false;
            themeNight.checked = false;
            themeDefault.checked = true;
        }
    }

    updateCheckboxState();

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
        updateCheckboxState();
    }

    if (themeDay) {
        themeDay.addEventListener('change', function() {
            if (this.checked) {
                handleThemeChange('day');
            }
        });
    }

    if (themeNight) {
        themeNight.addEventListener('change', function() {
            if (this.checked) {
                handleThemeChange('night');
            }
        });
    }

    if (themeDefault) {
        themeDefault.addEventListener('change', function() {
            if (this.checked) {
                handleThemeChange('default');
            }
        });
    }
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




loadGetHtml().then(() => {

})