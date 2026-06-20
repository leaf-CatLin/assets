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

function AddMyQQ(){
    const uin = "3890320020";
    const ua = navigator.userAgent.toLowerCase();
    const isMobile = /mobi|android|iphone|ipad|ipod/i.test(navigator.userAgent);

    function openByLink(url){
        // 通过隐藏 <a> 标签点击，兼容性比 window.location.href 更好
        const a = document.createElement("a");
        a.href = url;
        a.rel = "noopener noreferrer";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    }

    function openWebFallback(){
        // 通用回退：网页版加好友
        window.open(`https://qm.qq.com/q/`, "_blank");
    }

    if (isMobile) {
        // ========== 移动端：优先尝试移动端协议，失败则网页版 ==========
        // Android: mqqwpa://im/chat?chat_type=wpa&uin=xxx&version=1
        // iOS: mqqapi://card/show_pslcard?src_type=internal&version=1&uin=xxx
        let mobileUrl = "";
        if (ua.indexOf("iphone") !== -1 || ua.indexOf("ipad") !== -1) {
            mobileUrl = `mqqapi://card/show_pslcard?src_type=internal&version=1&uin=${uin}`;
        } else {
            mobileUrl = `mqqwpa://im/chat?chat_type=wpa&uin=${uin}&version=1`;
        }
        openByLink(mobileUrl);

        // 移动端 2秒回退
        const start = Date.now();
        setTimeout(function() {
            if (document.hasFocus() && Date.now() - start < 2500) {
                openWebFallback();
            }
        }, 2000);

    } else if (ua.indexOf("mac") !== -1) {
        // ========== Mac 端：尝试 macQQ 协议 + 网页版回退 ==========
        openByLink(`qq://im/chat?chat_type=wpa&uin=${uin}&version=1&src_type=web`);

        const start = Date.now();
        setTimeout(function() {
            if (document.hasFocus() && Date.now() - start < 3500) {
                openWebFallback();
            }
        }, 3000);

    } else {
        // ========== Windows / Linux：tencent:// 协议 + 网页版回退 ==========
        openByLink(`tencent://AddContact/?fromId=50&fromSubId=1&subcmd=all&uin=${uin}`);

        const start = Date.now();
        setTimeout(function() {
            if (document.hasFocus() && Date.now() - start < 3500) {
                openWebFallback();
            }
        }, 3000);
    }
}