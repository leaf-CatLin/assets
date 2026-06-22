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