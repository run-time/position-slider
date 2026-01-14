class PositionSlider extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._values = [];
    this._currentIndex = 0;
    this._shouldDispatchChange = false;
  }

  static get observedAttributes() {
    return ['values', 'current-value', 'label', 'show-label', 'show-ticks', 'selected-label-color', 'color', 'left-color', 'middle-color', 'right-color'];
  }

  connectedCallback() {
    this._parseValues();
    this._render();
    this._attachEventListeners();
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return;

    if (name === 'values') {
      this._parseValues();
      this._render();
      this._attachEventListeners();
    } else if (name === 'current-value') {
      this._parseCurrentValue();
      this._updateDisplay();
    } else if (name === 'label' || name === 'show-label' || name === 'show-ticks' || name === 'selected-label-color' || name === 'color' || name === 'left-color' || name === 'middle-color' || name === 'right-color') {
      this._render();
      this._attachEventListeners();
    }
  }

  _parseValues() {
    const valuesAttr = this.getAttribute('values');
    if (valuesAttr) {
      this._values = valuesAttr.split(',').map(v => v.trim());
      if (this._values.length === 0) {
        this._values = ['Option 1', 'Option 2', 'Option 3'];
      }
    }
    this._parseCurrentValue();
  }

  _parseCurrentValue() {
    const currentValueAttr = this.getAttribute('current-value');
    if (currentValueAttr) {
      const index = this._values.indexOf(currentValueAttr);
      if (index !== -1) {
        this._currentIndex = index;
      }
    } else {
      this._currentIndex = 0;
    }
  }

  _isColorValid(c) {
    function getColorCSS(color) {
      const ele = document.createElement('div');
      ele.style.color = color;
      return ele.style.color.split(/\s+/).join('').toLowerCase();
    }
    const s = getColorCSS(c);
    return (s) ? true : false;
  }

  _getValidColor() {
    const colorAttr = this.getAttribute('color');
    if (colorAttr && this._isColorValid(colorAttr)) {
      return colorAttr;
    }
    return '#000000';
  }

  _hasGradient() {
    const leftColor = this.getAttribute('left-color');
    const rightColor = this.getAttribute('right-color');
    return leftColor && rightColor && this._isColorValid(leftColor) && this._isColorValid(rightColor);
  }

  _getGradientCSS() {
    const leftColor = this.getAttribute('left-color');
    const middleColor = this.getAttribute('middle-color');
    const rightColor = this.getAttribute('right-color');

    if (!this._hasGradient()) return null;

    if (middleColor && this._isColorValid(middleColor)) {
      return `linear-gradient(to right, ${leftColor} 0%, ${middleColor} 50%, ${rightColor} 100%)`;
    } else {
      return `linear-gradient(to right, ${leftColor} 0%, ${rightColor} 100%)`;
    }
  }

  _hexToRgb(hex) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : null;
  }

  _rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(x => {
      const hex = x.toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    }).join('');
  }

  _interpolateColor(color1, color2, factor) {
    const rgb1 = this._hexToRgb(color1);
    const rgb2 = this._hexToRgb(color2);
    if (!rgb1 || !rgb2) return color1;

    const r = Math.round(rgb1.r + (rgb2.r - rgb1.r) * factor);
    const g = Math.round(rgb1.g + (rgb2.g - rgb1.g) * factor);
    const b = Math.round(rgb1.b + (rgb2.b - rgb1.b) * factor);

    return this._rgbToHex(r, g, b);
  }

  _getGradientColorAtPosition(percentage) {
    const leftColor = this.getAttribute('left-color');
    const middleColor = this.getAttribute('middle-color');
    const rightColor = this.getAttribute('right-color');

    if (!this._hasGradient()) return this._getValidColor();

    const factor = percentage / 100;

    if (middleColor && this._isColorValid(middleColor)) {
      if (factor < 0.5) {
        return this._interpolateColor(leftColor, middleColor, factor * 2);
      } else {
        return this._interpolateColor(middleColor, rightColor, (factor - 0.5) * 2);
      }
    } else {
      return this._interpolateColor(leftColor, rightColor, factor);
    }
  }

  _getSelectedLabelColor(percentage) {
    const selectedLabelColor = this.getAttribute('selected-label-color');
    if (selectedLabelColor && this._isColorValid(selectedLabelColor)) {
      return selectedLabelColor;
    }
    // Fall back to gradient color if gradient is defined
    if (this._hasGradient()) {
      return this._getGradientColorAtPosition(percentage);
    }
    // Fall back to default slider color
    return this._getValidColor();
  }

  _getStaticGradientCSS() {
    const leftColor = this.getAttribute('left-color');
    const middleColor = this.getAttribute('middle-color');
    const rightColor = this.getAttribute('right-color');

    if (!this._hasGradient()) return null;

    if (middleColor && this._isColorValid(middleColor)) {
      return `linear-gradient(to right, ${leftColor} 0%, ${middleColor} 50%, ${rightColor} 100%)`;
    } else {
      return `linear-gradient(to right, ${leftColor} 0%, ${rightColor} 100%)`;
    }
  }

  _render() {
    const currentValue = this._values[this._currentIndex] || '';
    const showStops = this.getAttribute('show-ticks') === 'true';
    const showLabel = this.getAttribute('show-label') !== 'false';
    const labelAttr = this.getAttribute('label');
    const displayValue = labelAttr ? `${labelAttr}: ${currentValue}` : currentValue;
    const sliderColor = this._getValidColor();
    const staticGradient = this._getStaticGradientCSS();

    this.shadowRoot.innerHTML = `
                    <style>
                        :host {
                            --slider-color: ${sliderColor};
                            --slider-bg: #e0e0e0;
                            --text-color: #333;
                        }

                        .slider-container {
                            width: 100%;
                        }

                        .slider-label {
                            font-weight: 600;
                            color: var(--text-color);
                            font-size: 0.95em;
                            margin-bottom: 12px;
                        }

                        .track-wrapper {
                            position: relative;
                            flex: 1;
                        }

                        .slider-track {
                            width: 100%;
                            height: 6px;
                            background: var(--slider-bg);
                            border-radius: 0;
                            position: relative;
                            cursor: pointer;
                            margin: 20px 0;
                        }

                        .slider-fill {
                            height: 100%;
                            background: ${staticGradient || `var(--slider-color)`};
                            background-size: var(--track-width, 100%);
                            background-position: 0 0;
                            background-repeat: no-repeat;
                            border-radius: 0;
                            position: absolute;
                            top: 0;
                            left: 0;
                        }

                        .slider-fade {
                            height: 100%;
                            background: ${staticGradient || `var(--slider-color)`};
                            background-size: var(--track-width, 100%);
                            background-position: var(--fade-position, 0);
                            background-repeat: no-repeat;
                            border-radius: 0;
                            position: absolute;
                            top: 0;
                            opacity: 0.2;
                        }

                        .slider-thumb {
                            position: absolute;
                            top: 50%;
                            transform: translate(-50%, -50%);
                            width: 24px;
                            height: 24px;
                            background: white;
                            border: 3px solid var(--thumb-color, var(--slider-color));
                            border-radius: 50%;
                            cursor: grab;
                            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
                            z-index: 10;
                        }

                        .slider-thumb:hover {
                            box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
                        }

                        .slider-thumb:hover::after {
                            content: attr(data-tooltip);
                            position: absolute;
                            bottom: 100%;
                            left: 50%;
                            transform: translateX(-50%);
                            background: var(--tooltip-bg, #000000);
                            color: white;
                            padding: 4px 8px;
                            border-radius: 4px;
                            font-size: 0.85em;
                            white-space: nowrap;
                            margin-bottom: 8px;
                            pointer-events: none;
                        }

                        .slider-thumb:active {
                            cursor: grabbing;
                        }

                        .tick-marks {
                            position: absolute;
                            top: 0;
                            left: 0;
                            width: 100%;
                            height: 100%;
                            pointer-events: none;
                        }

                        .tick {
                            position: absolute;
                            width: 1px;
                            height: 20px;
                            background: var(--slider-color);
                            opacity: 0.3;
                            top: 6px;
                            transform: translateX(-50%);
                        }

                        .labels-container {
                            position: relative;
                            height: 1.5em;
                            margin-top: 28px;
                            font-size: 0.85em;
                            color: #999;
                        }

                        .label {
                            position: absolute;
                            top: 0;
                            transform: translateX(-50%);
                            white-space: nowrap;
                        }

                        .current-value {
                            text-align: center;
                            margin-top: 15px;
                            font-weight: 600;
                            color: var(--text-color);
                            font-size: 1.1em;
                        }

                        .controls-wrapper {
                            display: flex;
                            align-items: flex-start;
                            gap: 12px;
                            justify-content: center;
                        }

                        .chevron-button {
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            width: 40px;
                            height: 40px;
                            background: transparent;
                            border-radius: 4px;
                            cursor: pointer;
                            transition: all 0.2s;
                            color: #b3b3b3;
                            margin-top: 4px;
                            border: none;
                        }

                        .chevron-button:hover:not(:disabled) {
                            color: black;
                        }

                        .chevron-button:disabled {
                            opacity: 0.4;
                            cursor: not-allowed;
                            border-color: #ccc;
                            color: #ccc;
                        }

                        .chevron-button:active:not(:disabled) {
                            transform: scale(0.95);
                        }
                    </style>

                    <div class="slider-container">
                        ${showLabel ? `<div class="slider-label">${displayValue}</div>` : ''}
                        <div class="controls-wrapper">
                            <button class="chevron-button" id="chevron-prev" aria-label="Previous">
                                <svg width="32" height="32" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="round">
                                    <polyline points="10 13 4 8 10 3"></polyline>
                                </svg>
                            </button>
                            <div class="track-wrapper">
                                <div class="slider-track">
                                    <div class="slider-fill"></div>
                                    <div class="slider-fade"></div>
                                    <div class="slider-thumb"></div>
                                    ${showStops ? `<div class="tick-marks">
                                        ${this._values.map((val, idx) => {
      const percentage = (idx / (this._values.length - 1)) * 100;
      let offset = 0;
      if (idx === 0) offset = 1;
      else if (idx === this._values.length - 1) offset = -1;
      return `<div class="tick" style="left: ${percentage}%; transform: translateX(calc(-50% + ${offset}px))"></div>`;
    }).join('')}
                                    </div>` : ''}
                                </div>
                                ${showStops ? `<div class="labels-container">
                                    ${this._values.map((val, idx) => {
      const percentage = (idx / (this._values.length - 1)) * 100;
      const isSelected = idx === this._currentIndex;
      const labelColor = isSelected ? `color: ${this._getGradientColorAtPosition(percentage)};` : '';
      return `<div class="label" style="left: ${percentage}%; ${labelColor}">${val}</div>`;
    }).join('')}
                                </div>` : ''}
                            </div>
                            <button class="chevron-button" id="chevron-next" aria-label="Next">
                                <svg width="32" height="32" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="round">
                                    <polyline points="6 13 12 8 6 3"></polyline>
                                </svg>
                            </button>
                        </div>
                    </div>
                `;
    this._updateDisplay();
  }

  _checkLabelOverlap() {
    setTimeout(() => {
      const labelsContainer = this.shadowRoot.querySelector('.labels-container');
      if (!labelsContainer) return;

      const labels = Array.from(labelsContainer.querySelectorAll('.label'));
      if (labels.length < 2) return;

      let hasOverlap = false;
      for (let i = 0; i < labels.length - 1; i++) {
        const rect1 = labels[i].getBoundingClientRect();
        const rect2 = labels[i + 1].getBoundingClientRect();

        if (rect1.right > rect2.left) {
          hasOverlap = true;
          break;
        }
      }

      if (hasOverlap) {
        labelsContainer.style.display = 'none';
      } else {
        labelsContainer.style.display = 'block';
      }
    }, 0);
  }

  _attachEventListeners() {
    const track = this.shadowRoot.querySelector('.slider-track');
    const thumb = this.shadowRoot.querySelector('.slider-thumb');
    const chevronPrev = this.shadowRoot.querySelector('#chevron-prev');
    const chevronNext = this.shadowRoot.querySelector('#chevron-next');
    let isDragging = false;

    this._checkLabelOverlap();
    window.addEventListener('resize', () => this._checkLabelOverlap());

    // Chevron button listeners
    if (chevronPrev) {
      chevronPrev.addEventListener('click', () => {
        if (this._currentIndex > 0) {
          this._currentIndex--;
          this._updateDisplay();
          this._dispatchChangeEvent();
        }
      });
    }

    if (chevronNext) {
      chevronNext.addEventListener('click', () => {
        if (this._currentIndex < this._values.length - 1) {
          this._currentIndex++;
          this._updateDisplay();
          this._dispatchChangeEvent();
        }
      });
    }

    // Label click listeners
    const labels = this.shadowRoot.querySelectorAll('.label');
    labels.forEach((label, idx) => {
      label.style.cursor = 'pointer';
      label.addEventListener('click', () => {
        this._currentIndex = idx;
        this._updateDisplay();
        this._dispatchChangeEvent();
      });
    });

    const updateSlider = (clientX) => {
      const rect = track.getBoundingClientRect();
      const x = clientX - rect.left;
      const percentage = Math.max(0, Math.min(1, x / rect.width));

      const stepWidth = 1 / (this._values.length - 1);
      let closestIndex = 0;
      let closestDistance = Infinity;

      for (let i = 0; i < this._values.length; i++) {
        const distance = Math.abs(percentage - i * stepWidth);
        if (distance < closestDistance) {
          closestDistance = distance;
          closestIndex = i;
        }
      }

      this._currentIndex = closestIndex;
      this._updateDisplay();
      this._dispatchChangeEvent();
    };

    track.addEventListener('mousedown', (e) => {
      isDragging = true;
      updateSlider(e.clientX);
    });

    document.addEventListener('mousemove', (e) => {
      if (isDragging) {
        updateSlider(e.clientX);
      }
    });

    document.addEventListener('mouseup', () => {
      isDragging = false;
    });

    // Touch support
    track.addEventListener('touchstart', (e) => {
      isDragging = true;
      updateSlider(e.touches[0].clientX);
    });

    document.addEventListener('touchmove', (e) => {
      if (isDragging) {
        updateSlider(e.touches[0].clientX);
      }
    });

    document.addEventListener('touchend', () => {
      isDragging = false;
    });

    // Click on track
    track.addEventListener('click', (e) => {
      updateSlider(e.clientX);
    });
  }

  _updateDisplay() {
    const fill = this.shadowRoot.querySelector('.slider-fill');
    const fade = this.shadowRoot.querySelector('.slider-fade');
    const thumb = this.shadowRoot.querySelector('.slider-thumb');
    const track = this.shadowRoot.querySelector('.slider-track');
    const sliderLabel = this.shadowRoot.querySelector('.slider-label');
    const chevronPrev = this.shadowRoot.querySelector('#chevron-prev');
    const chevronNext = this.shadowRoot.querySelector('#chevron-next');
    const labelAttr = this.getAttribute('label');

    const percentage = (this._currentIndex / (this._values.length - 1)) * 100;

    // Calculate positions for static gradient effect
    if (track && this._hasGradient()) {
      const trackRect = track.getBoundingClientRect();
      const trackWidth = trackRect.width;
      this.style.setProperty('--track-width', trackWidth + 'px');

      // Fade position needs to account for where it starts in the gradient
      const fillWidth = (percentage / 100) * trackWidth;
      this.style.setProperty('--fade-position', -fillWidth + 'px');
    }

    fill.style.width = percentage + '%';
    if (fade) {
      fade.style.left = percentage + '%';
      fade.style.width = (100 - percentage) + '%';
    }
    thumb.style.left = percentage + '%';

    // Update thumb tooltip and aria-label
    const currentValue = this._values[this._currentIndex];
    thumb.setAttribute('data-tooltip', currentValue);
    thumb.setAttribute('aria-label', currentValue);

    // Update thumb color to match gradient color at current position
    const thumbColor = this._getGradientColorAtPosition(percentage);
    this.style.setProperty('--thumb-color', thumbColor);

    // Update tooltip background color
    const tooltipBg = this.getAttribute('selected-label-color') && this._isColorValid(this.getAttribute('selected-label-color'))
      ? this.getAttribute('selected-label-color')
      : '#000000';
    this.style.setProperty('--tooltip-bg', tooltipBg);
    if (sliderLabel) {
      sliderLabel.textContent = labelAttr ? `${labelAttr}: ${currentValue}` : currentValue;
    }

    // Update label colors when showing stops
    const labels = this.shadowRoot.querySelectorAll('.label');
    if (labels.length > 0) {
      const percentage = (this._currentIndex / (this._values.length - 1)) * 100;
      const labelColor = this._getSelectedLabelColor(percentage);
      labels.forEach((label, idx) => {
        if (idx === this._currentIndex) {
          label.style.color = labelColor;
        } else {
          label.style.color = '#999';
        }
      });
    }

    // Update chevron disabled states
    if (chevronPrev) {
      chevronPrev.disabled = this._currentIndex === 0;
    }
    if (chevronNext) {
      chevronNext.disabled = this._currentIndex === this._values.length - 1;
    }
  }

  _dispatchChangeEvent() {
    this.setAttribute('current-value', this._values[this._currentIndex]);
    const changeDetail = {
      index: this._currentIndex,
      value: this._values[this._currentIndex]
    };
    this.dispatchEvent(new CustomEvent('change', {
      detail: changeDetail,
      bubbles: true,
      composed: true
    }));

    // Call onchange callback if defined
    if (typeof this._onchangeHandler === 'function') {
      this._onchangeHandler(changeDetail);
    }
  }

  get value() {
    return this._values[this._currentIndex];
  }

  set value(val) {
    const index = this._values.indexOf(val);
    if (index !== -1) {
      this._currentIndex = index;
      this._updateDisplay();
      this._dispatchChangeEvent();
    }
  }

  get index() {
    return this._currentIndex;
  }

  set index(idx) {
    if (idx >= 0 && idx < this._values.length) {
      this._currentIndex = idx;
      this._updateDisplay();
      this._dispatchChangeEvent();
    }
  }

  set onchange(handler) {
    this._onchangeHandler = handler;
  }

  get onchange() {
    return this._onchangeHandler;
  }
}

customElements.define('position-slider', PositionSlider);
