// 双背景图 自动备用图源
const bgList = {
    pc: [
        "/bg?type=pc",                             // 来自服务器
        "https://img.hk256.top/random?t=webp&o=h",
        "https://api.rls.icu/horizontal",
        "https://random.moejue.cn/randbg?type=pc"
    ],
    mobile: [
        "/bg?type=mobile",                        // 来自服务器
        "https://img.hk256.top/random?t=webp&o=v",
        "https://api.rls.icu/vertical",
        "https://api.sretna.cn/mobile"
    ]
};

// 加载图片并失败自动重试
function loadImage(urls, element) {
    let index = 0;
    function tryLoad() {
        if (index >= urls.length) return;
        const img = new Image();
        img.src = urls[index];
        img.onload = () => {
            element.style.backgroundImage = `url(${urls[index]})`;
        };
        img.onerror = () => {
            index++;
            tryLoad();
        };
    }
    tryLoad();
}


let Music = {
    "Masquerade":"//assets.crazying-dev.top/audio/Masquerade.mp3",
    "Trouble Maker":"//assets.crazying-dev.top/audio/Trouble-Maker.mp3",
    "Умри если меня не любишь":"//assets.crazying-dev.top/audio/Умри-если-меня-не-любишь.mp3",
    "不知道叫啥的音乐":"//assets.crazying-dev.top/audio/不知道叫啥的音乐.mp3",
    "喵早安1":"//assets.crazying-dev.top/audio/喵早安1.mp3",
    "喵早安2":"//assets.crazying-dev.top/audio/喵早安2.mp3",
    "喵早安3":"//assets.crazying-dev.top/audio/喵早安3.mp3",
    "洛少爷 不知道叫啥":"//assets.crazying-dev.top/audio/洛少爷-不知道叫啥.mp3",
    "王子健 歌名未知":"//assets.crazying-dev.top/audio/王子健-歌名未知.mp3",
    "玫瑰少年":"//assets.crazying-dev.top/audio/玫瑰少年.mp3",
    "魔道祖师翻唱":"//assets.crazying-dev.top/audio/魔道祖师翻唱.mp3"
}
