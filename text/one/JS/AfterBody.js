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
function DayorNightToTurnWithHead(DOM){
    let DayNight =DayorNight()
    if (DayNight === 1) {
        DOM.style.background = "#D8E6E4"
        DOM.style.color = "#1A2423"
    }
    else {
        DOM.style.backgroundColor = "#325a64"
        DOM.style.color = "#E8EEED"
    }
}
function DayorNightToTurnWithFooter(DOM){
    let DayNight =DayorNight()
    if (DayNight === 1) {
        DOM.style.color = "#1A2423"
    }
    else {
        DOM.style.color = "#E8EEED"
    }
}

const body = document.getElementById('body')
DayorNightToTurnWithHead(body)
const footer = document.getElementById('footer')
DayorNightToTurnWithFooter(footer)





loadGetHtml().then(() => {

})