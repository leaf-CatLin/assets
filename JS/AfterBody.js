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

            // 先清空
            uiContainer.innerHTML = '';

            // 创建临时容器
            const temp = document.createElement('div');
            temp.innerHTML = html;

            // 把所有节点挪进去，并自动执行script
            const arr = Array.from(temp.childNodes);
            arr.forEach(node => {
                // 如果是script标签，手动创建新script执行
                if(node.tagName === 'SCRIPT'){
                    let s = document.createElement('script');
                    // 复制属性
                    Array.from(node.attributes).forEach(attr=>{
                        s.setAttribute(attr.name, attr.value);
                    });
                    // 复制脚本内容
                    s.textContent = node.textContent;
                    uiContainer.appendChild(s);
                }else{
                    uiContainer.appendChild(node);
                }
            });

            // 初始化卡片
            if (window.initCards) {
                window.initCards();
            }
        })
        .catch(err => {
            console.error('加载GET页面失败：', err);
        });
}






const title = document.getElementById('title');
// 记录上一次状态
let isScreenSmall = null;
// 阈值
const WIDTH_LIMIT = 760;
// 执行判断逻辑
function checkScreenWidth() {
    console.log('winW Updata')
    const winW = window.innerWidth;
    // 本次状态
    const nowSmall = winW < WIDTH_LIMIT;
    // 状态没变 → 直接返回，不执行
    if (nowSmall === isScreenSmall) return;
    // 状态变更，更新记录 + 执行对应函数
    isScreenSmall = nowSmall;
    if (nowSmall) {
        winWSoSmall();
    } else {
        winWSoLange();
    }
}
// 页面初始化执行一次
checkScreenWidth();

// 窗口缩放监听
window.addEventListener('resize', checkScreenWidth);

// 你自己的两个方法
// 小屏：向下移动 + 淡出
function winWSoSmall() {
    title.style.top = `50px`;     /* 向下偏移 */
    title.style.opacity = `0`;    /* 淡出 */
    title.style.visibility = `hidden`;
}

// 大屏：回到原位置 + 显示
function winWSoLange() {
    title.style.top = `10px`;     /* 复位顶部 */
    title.style.opacity = `1`;    /* 淡入 */
    title.style.visibility = `visible`;
}







// 封装初始化逻辑，方便外部调用
function initCards() {
    // 1. 每次都重新获取所有 .card 元素（关键！）
    const CardList = document.querySelectorAll('.card');

    // 给所有card加过渡动画（让高度、透明度有渐变）
    CardList.forEach(el => {
        el.style.transition = "all 0.4s ease";
        // 关键：用max-height做动画，代替height:auto
        el.style.maxHeight = "0px";
        el.style.overflow = "hidden";
    });

    // 2. 绑定鼠标跟随效果（给所有卡片）
    document.addEventListener('mousemove', (e) => {
        CardList.forEach(el => {
            el.style.left = e.clientX + 'px';
            el.style.top = e.clientY + 'px';
        });
    });

    // 存放每个元素的定时器
    const hoverTimer = {};
    // 延时触发秒数 1秒
    const DELAY_TIME = 1000;

    // 3. 辅助函数：根据 from 属性筛选卡片
    function GetStrFromForCard(__s){
        return Array.from(CardList).filter(card => {
            return card.getAttribute('from') === __s;
        });
    }

    // 4. 单卡片事件绑定
    function EverFatherCardTransitionSet(__s){
        let temp = document.getElementById(__s)
        if(!temp) return;

        // 鼠标进入：延迟2秒再展开
        temp.addEventListener('mouseenter', ()=>{
            // 先清除旧定时器
            if (hoverTimer[__s]) clearTimeout(hoverTimer[__s]);
            // 2秒后执行展开
            hoverTimer[__s] = setTimeout(() => {
                Goto(__s);
            }, DELAY_TIME);
        });

        // 鼠标离开：立刻清除计时 + 立刻收起
        temp.addEventListener('mouseleave', ()=>{
            if (hoverTimer[__s]) {
                clearTimeout(hoverTimer[__s]);
                delete hoverTimer[__s];
            }
            GoOut(__s);
        });

        GoOut(__s)
    }

    // 5. 获取所有唯一的 from 属性值
    const CardFromList = [...new Set(
        Array.from(CardList)
            .map(item => item.getAttribute('from'))
            .filter(from => from && from.trim() !== '')
    )];

    console.log("CardFromList：", CardFromList);

    // 6. 批量绑定事件
    function EverFatherCardTransitionSetAPI() {
        CardFromList.forEach(val => {
            EverFatherCardTransitionSet(val);
        });
    }

    // 包含img标签 或 子元素有背景图
    function hasImageChild(el) {
        // 有img标签直接true
        if (el.querySelector('img')) return true;
        // 遍历子元素查背景图
        const children = el.querySelectorAll('*');
        for (let item of children) {
            const bg = getComputedStyle(item).backgroundImage;
            if (bg && bg !== 'none') return true;
        }
        return false;
    }

    // 7. 卡片事件函数
    function Goto(__s){
        console.log(`Mouse Go to ${__s}`);
        GetStrFromForCard(__s).forEach(card => {
            card.style.color = `rgba(0,0,0,1)`;
            card.style.backgroundColor = `rgba(142, 142, 142, 0.6)`;
            if (card.tagName.toLowerCase() === 'img'){
                card.style.minHeight = '120px';
            }else if(hasImageChild(card)){
                card.style.minHeight = '120px';
            } else{
                // 关键：给一个足够大的max-height实现自适应动画
                card.style.minHeight = '20px';
            }
        });
    }

    function GoOut(__s) {
        console.log(`Mouse Go out ${__s}`);
        GetStrFromForCard(__s).forEach(card => {
            card.style.color = `rgba(0, 0, 0, 0)`;
            card.style.backgroundColor = `rgba(0, 0, 0, 0)`;
            card.style.minHeight = '0';
            // 收起 max-height 实现动画收缩
            card.style.maxHeight = '0px';
        });
    }

    // 8. 执行批量绑定
    EverFatherCardTransitionSetAPI();
}

// 页面 DOM 加载完成时，执行一次初始化
window.addEventListener('DOMContentLoaded', () => {
    initCards();
});

// 关键：把 initCards 暴露到全局，让 HTML 可以调用
window.initCards = initCards;





// 把年份写入span标签
document.getElementById('year').textContent = new Date().getFullYear();

// ============================================================
// 作品列表（workList）全局数据
// ============================================================
window.WorkList = [];

// 加载作品列表数据（仅获取，不渲染）
function loadWorkListData() {
    const workFrom = "https://api.crazying-dev.top/work";
    return fetch(workFrom)
        .then(res => res.json())
        .then(list => {
            console.log("Get list", list);
            window.WorkList = list;
            return list;
        })
        .catch(err => {
            console.error("Get error", err);
            return [];
        });
}
window.loadWorkListData = loadWorkListData;

// 页面加载完成时自动获取数据
window.addEventListener('DOMContentLoaded', () => {
    loadWorkListData();
});

// ============================================================
// 作品卡片渲染 & 弹窗（全局共享）
// ============================================================
window.closePageWindow = function() {
    const PageWindow = document.getElementById("PageWindow");
    if (PageWindow) {
        PageWindow.innerHTML = '';
        PageWindow.style.display = 'none';
    }
};

window.buildProjectOptions = function() {
    if (!window.WorkList || window.WorkList.length === 0) {
        return '<option value="">（暂无项目）</option>';
    }
    let options = '<option value="" disabled selected hidden>请选择要申请的项目</option>';
    window.WorkList.forEach(function(job) {
        if (job["join"] !== 0 && job["join"] !== undefined && job["join"] !== null) {
            options += `<option value="${job["name"]}">${job["name"]}</option>`;
        }
    });
    return options;
};

window.join = function() {
    const PageWindow = document.getElementById("PageWindow");
    if (!PageWindow) return;
    const optionsHtml = window.buildProjectOptions();
    PageWindow.style.display = 'flex';
    PageWindow.innerHTML = `
        <div class="page-window-overlay" onclick="closePageWindow()"></div>
        <div class="page-window-box">
            <button class="page-window-close" onclick="closePageWindow()">×</button>
            <h2 class="page-window-title">撰写申请</h2>

            <p class="page-window-label">联系方式（邮箱或QQ）</p>
            <input class="page-window-input"
                   id="PageWindowWithInputWithCon"
                   type="text"
                   placeholder="请输入您的邮箱或QQ号"
                   autocomplete="off">

            <p class="page-window-label">申请的项目</p>
            <select class="page-window-select" id="PageWindowProjectSelect">
                ${optionsHtml}
            </select>

            <button class="page-window-submit" id="PageWindowSubmitBtn" onclick="SendEmail()">
                提交申请
            </button>
            <p class="page-window-tip" id="PageWindowTip"></p>
        </div>
    `;
};

window.SendEmail = function() {
    const contact = document.getElementById('PageWindowWithInputWithCon').value.trim();
    const projectSelect = document.getElementById('PageWindowProjectSelect');
    const objName = projectSelect.value;
    const tip = document.getElementById('PageWindowTip');
    const submitBtn = document.getElementById('PageWindowSubmitBtn');

    if (!contact) {
        tip.textContent = '请填写联系方式';
        tip.className = 'page-window-tip error';
        return;
    }
    if (!objName) {
        tip.textContent = '请选择要申请的项目';
        tip.className = 'page-window-tip error';
        return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = '提交中…';
    tip.textContent = '';
    tip.className = 'page-window-tip';

    fetch('https://api.crazying-dev.top/SendEmail', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            to: '3890320020@qq.com',
            subject: `【加入申请】${objName}`,
            message: `项目：${objName}\n联系方式：${contact}\n\n（自动邮件，请勿直接回复）`
        })
    })
    .then(res => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
    })
    .then(data => {
        tip.textContent = '提交成功！感谢您的申请';
        tip.className = 'page-window-tip success';
        submitBtn.textContent = '已提交';
        setTimeout(closePageWindow, 2000);
    })
    .catch(err => {
        console.error('提交失败', err);
        tip.textContent = '提交失败，请稍后重试';
        tip.className = 'page-window-tip error';
        submitBtn.disabled = false;
        submitBtn.textContent = '重新提交';
    });
};

window.help = function() {
    const PageWindow = document.getElementById("PageWindow");
    if (!PageWindow) return;
    PageWindow.style.display = 'flex';
    PageWindow.innerHTML = `
        <div class="page-window-overlay" onclick="closePageWindow()"></div>
        <div class="page-window-box" style="text-align:center; padding: 20px;">
            <button class="page-window-close" onclick="closePageWindow()">×</button>
            <img class="page-window-help-img"
                 src="//img.crazying-dev.top/other/help.png"
                 alt="赞助我们">
        </div>
    `;
};

// 渲染作品列表（通用：用于首页 / MyWriter）
window.renderWorkList = function(targetEl) {
    if (!window.WorkList || window.WorkList.length === 0) {
        // 数据还没加载完，等 loadWorkListData 完成后重试
        return setTimeout(() => window.renderWorkList(targetEl), 100;
    }
    if (!targetEl) return;
    let end = "";
    window.WorkList.forEach(function(ListJob) {
        let joinClass = "work-btn";
        let helpClass = "work-btn";
        let linkClass = "work-link";

        if (ListJob["join"] === 0) {
            joinClass += " disabled";
        } else {
            joinClass += " active";
        }
        if (ListJob["help"] === 0) {
            helpClass += " disabled";
        } else {
            helpClass += " active";
        }
        if (ListJob["run"] === 1) {
            linkClass += " running";
        } else {
            linkClass += " stopped";
        }

        end = end +
            "<div class='work-card'>" +
            `    <a href="${ListJob["from"] || '#'}" class='${linkClass}'>` +
            `        <span class='work-name' title='${ListJob["name"]}'>${ListJob["name"]}</span>` +
            "    </a>" +
            "    <div class='work-actions'>" +
            `        <button class='${joinClass}' onclick='join()'>加入</button>` +
            `        <button class='${helpClass}' onclick='help()'>赞助</button>` +
            "    </div>" +
            "</div>";
    });
    targetEl.innerHTML = end;
};


if (typeof a !== 'undefined'){
    console.log('Be Ok')
}else{
    // 先加载页面内容，再执行Card、背景逻辑
    loadGetHtml().then(() => {
        // 1. 初始化背景
        const bg1 = document.querySelector('.bg-box-for1');
        const bg2 = document.querySelector('.bg-box-for2');
        loadImage(bgList.pc, bg1);
        loadImage(bgList.mobile, bg2);

        // 2. 再加载Card、window相关JS（保证在内容之后执行）
        initCards()

        // 3. 加载作品列表数据
        loadWorkListData();
    });
}