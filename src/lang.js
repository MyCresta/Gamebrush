import idiom from "idiom.js";

const lang = idiom({
    default: {
        welcome: "Welcome!"
    }
});

export default lang(window.navigator.language);
