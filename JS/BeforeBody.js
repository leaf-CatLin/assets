import * as bg from "//assets.crazying-dev.top/JS/all.js";


document.addEventListener('DOMContentLoaded', function() {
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
                    if (node.tagName === 'SCRIPT') {
                        let s = document.createElement('script');
                        // 复制属性
                        Array.from(node.attributes).forEach(attr => {
                            s.setAttribute(attr.name, attr.value);
                        });
                        // 复制脚本内容
                        s.textContent = node.textContent;
                        uiContainer.appendChild(s);
                    } else {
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

    import * as window from "//assets.crazying-dev.top/JS/window.js"
    import * as Card from "//assets.crazying-dev.top/JS/Card.js"



    // 把年份写入span标签
    document.getElementById('year').textContent = new Date().getFullYear();

    // 先加载页面内容，再执行Card、背景逻辑
    loadGetHtml().then(() => {
        // 1. 初始化背景
        const bg1 = document.querySelector('.bg-box-for1');
        const bg2 = document.querySelector('.bg-box-for2');
        loadImage(bgList.pc, bg1);
        loadImage(bgList.mobile, bg2);
        

        let s2 = document.createElement('script');
        s2.src = "//assets.crazying-dev.top/JS/Card.js";
        document.body.appendChild(s2);

        let s3 = document.createElement('script');
        s3.src = "//assets.crazying-dev.top/JS/all.js";
        document.body.appendChild(s3);
    });
});
