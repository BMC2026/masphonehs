function applyHubSpotMask() {
    const selector = 'input[name*="phone"], input[name*="telefone"], input[type="tel"], input.hs-input[type="number"], .hs-phone-number input';
    const pierceAndFind = (root) => {
        let elements = Array.from(root.querySelectorAll(selector));
        const allElements = root.querySelectorAll('*');
        for (let el of allElements) {
            if (el.shadowRoot) {
                elements = elements.concat(pierceAndFind(el.shadowRoot));
            }
        }
        const iframes = root.querySelectorAll('iframe');
        for (let iframe of iframes) {
            try {
                const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
                if (iframeDoc) {
                    elements = elements.concat(pierceAndFind(iframeDoc));
                }
            } catch (e) {
            }
        }
        return elements;
    };
    const attachMask = () => {
        const phoneInputs = pierceAndFind(document);
        let found = false;
        phoneInputs.forEach(input => {
            if (input.dataset.maskAttached) return;

            const name = (input.name || "").toLowerCase();
            const isPhone = name.includes('phone') || name.includes('telefone') || input.closest('.hs-phone-number') || input.type === 'tel';
            if (!isPhone) return;
            input.dataset.maskAttached = "true";
            found = true;
            if (input.type === 'number') {
                input.type = 'tel';
            }
            input.removeAttribute('maxlength');
            const doc = input.ownerDocument;
            const win = doc.defaultView || window;
            const setNativeValue = (val) => {
                const protoSet = Object.getOwnPropertyDescriptor(win.HTMLInputElement.prototype, 'value').set;
                if (protoSet) {
                    protoSet.call(input, val);
                } else {
                    input.value = val;
                }
            };
            const triggerEvent = (eventName) => {
                const event = new win.Event(eventName, { bubbles: true });
                input.dispatchEvent(event);
            };
            const formatPhone = (e) => {
                if (input.isFormatting) return;
                input.isFormatting = true;

                let v = input.value.replace(/\D/g, "");
                if (v.length > 11) v = v.slice(0, 11);

                let formatted = "";
                if (v.length > 0) {
                    formatted = "(" + v.substring(0, 2);
                    if (v.length > 2) {
                        if (v.length > 10) {
                            formatted += ") " + v.substring(2, 7) + "-" + v.substring(7, 11);
                        } else if (v.length > 6) {
                            formatted += ") " + v.substring(2, 6) + "-" + v.substring(6, 10);
                        } else {
                            formatted += ") " + v.substring(2);
                        }
                    }
                } else if (input.value.includes("(")) {
                    formatted = "(";
                }
                if (input.value !== formatted) {
                    setNativeValue(formatted);
                    triggerEvent('input');
                    triggerEvent('change');
                }
                input.isFormatting = false;
            };
            input.addEventListener('input', formatPhone);
            input.addEventListener('focus', () => {
                if (!input.value) { setNativeValue("("); triggerEvent('input'); }
            });
            input.addEventListener('blur', () => {
                if (input.value === "(" || input.value.trim() === "") { setNativeValue(""); triggerEvent('input'); }
            });

            formatPhone();
        });
        return found;
    };
    let attempts = 0;
    const interval = setInterval(() => {
        attempts++;
        if (attachMask()) {
            clearInterval(interval);
        } else if (attempts > 50) {
            clearInterval(interval);
        }
    }, 500);
}
window.applyHubSpotMask = applyHubSpotMask;
