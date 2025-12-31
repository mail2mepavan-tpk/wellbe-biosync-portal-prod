// Be Well — Specials Popup (sitewide injector)
// Safe from CSS conflicts, no frameworks required.
(function () {
  document.addEventListener('DOMContentLoaded', function () {
    // Avoid double-injection
    if (document.getElementById('bw-specials-float')) return;

    // Build container
    const float = document.createElement('div');
    float.id = 'bw-specials-float';
    float.setAttribute('aria-live','polite');
    float.style.position = 'fixed';
    float.style.right = '0';  // Right side of page
    float.style.top = '30%';  // Higher up on the page to avoid Charlie
    float.style.transform = 'translateY(-50%)';  // Center vertically
    float.style.zIndex = '2147483647'; // above everything
    float.style.pointerEvents = 'auto';
    float.style.display = 'none'; // Start hidden
    float.style.opacity = '0';
    float.style.transition = 'opacity 0.5s ease-in';

    // Container for button and close X
    const container = document.createElement('div');
    container.style.position = 'relative';

    // Button (inline styles to avoid external CSS conflicts)
    const btn = document.createElement('button');
    btn.id = 'bw-open-specials';
    btn.type = 'button';
    btn.textContent = "See Our Specials";
    btn.style.borderRadius = '0 12px 12px 0';  // Rounded on right side only
    btn.style.padding = '20px 30px';  // Much bigger
    btn.style.fontSize = '18px';  // Bigger text
    btn.style.fontWeight = '600';
    btn.style.border = '0';
    btn.style.cursor = 'pointer';
    btn.style.boxShadow = '0 4px 20px rgba(0,0,0,.2)';
    btn.style.transition = 'all .3s ease';
    btn.style.background = '#A47C5B';
    btn.style.color = '#fff';
    btn.style.whiteSpace = 'nowrap';
    btn.onmouseenter = () => { 
        btn.style.background = '#8B6848'; 
        btn.style.boxShadow = '0 6px 30px rgba(0,0,0,.3)';
        btn.style.paddingRight = '35px';
    };
    btn.onmouseleave = () => { 
        btn.style.background = '#A47C5B'; 
        btn.style.boxShadow = '0 4px 20px rgba(0,0,0,.2)';
        btn.style.paddingRight = '30px';
    };

    // Close button
    const closeBtn = document.createElement('button');
    closeBtn.innerHTML = '×';
    closeBtn.style.position = 'absolute';
    closeBtn.style.top = '5px';
    closeBtn.style.right = '10px';
    closeBtn.style.width = '20px';
    closeBtn.style.height = '20px';
    closeBtn.style.borderRadius = '50%';
    closeBtn.style.border = 'none';
    closeBtn.style.background = 'rgba(255, 255, 255, 0.3)';
    closeBtn.style.color = '#fff';
    closeBtn.style.fontSize = '16px';
    closeBtn.style.fontWeight = 'normal';
    closeBtn.style.cursor = 'pointer';
    closeBtn.style.display = 'flex';
    closeBtn.style.alignItems = 'center';
    closeBtn.style.justifyContent = 'center';
    closeBtn.style.lineHeight = '1';
    closeBtn.style.padding = '0';
    closeBtn.style.transition = 'all .2s ease';
    closeBtn.onmouseenter = () => { 
        closeBtn.style.background = 'rgba(255, 255, 255, 0.5)';
    };
    closeBtn.onmouseleave = () => { 
        closeBtn.style.background = 'rgba(255, 255, 255, 0.3)';
    };
    closeBtn.onclick = (e) => {
        e.stopPropagation();
        float.style.opacity = '0';
        setTimeout(() => {
            float.style.display = 'none';
        }, 500);
    };

    // Modal
    const modal = document.createElement('div');
    modal.id = 'bw-specials-modal';
    modal.setAttribute('aria-hidden','true');
    Object.assign(modal.style, {
      position:'fixed', inset:'0', background:'rgba(0,0,0,.4)',
      display:'none', zIndex:'2147483647', backdropFilter:'blur(2px)'
    });

    const dialog = document.createElement('div');
    Object.assign(dialog.style, {
      background:'#fff', maxWidth:'420px', margin:'10vh auto', padding:'30px',
      borderRadius:'12px', boxShadow:'0 10px 40px rgba(0,0,0,.2)', position:'relative',
      fontFamily:'system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif'
    });

    const close = document.createElement('button');
    close.setAttribute('aria-label','Close');
    close.innerHTML = '&times;';
    Object.assign(close.style, {
      background:'transparent', border:'0', fontSize:'28px',
      position:'absolute', right:'15px', top:'15px', cursor:'pointer', color:'#999'
    });
    close.onmouseenter = () => close.style.color = '#333';
    close.onmouseleave = () => close.style.color = '#999';

    const h3 = document.createElement('h3');
    h3.textContent = "Get our weekly specials";
    h3.style.margin = '0 0 15px 0';
    h3.style.fontSize = '24px';
    h3.style.color = '#333';

    const p = document.createElement('p');
    p.textContent = "Enter your email to see this week's specials and receive Monday updates.";
    p.style.color = '#666';
    p.style.marginBottom = '20px';
    p.style.lineHeight = '1.5';

    const form = document.createElement('form');
    form.id = 'bw-specials-form';
    form.setAttribute('novalidate','');

    const email = document.createElement('input');
    email.type = 'email';
    email.name = 'email';
    email.placeholder = 'you@example.com';
    Object.assign(email.style, {
      width:'100%', padding:'12px 16px', border:'1px solid #ddd',
      borderRadius:'6px', fontSize:'16px', marginBottom:'15px'
    });
    email.onfocus = () => email.style.borderColor = '#A47C5B';
    email.onblur = () => email.style.borderColor = '#ddd';

    const submit = document.createElement('button');
    submit.type = 'submit';
    submit.textContent = 'Show me the specials';
    Object.assign(submit.style, {
      width:'100%', padding:'12px 20px', fontSize:'16px', border:'0',
      borderRadius:'6px', background:'#A47C5B', color:'#fff', cursor:'pointer'
    });

    const msg = document.createElement('div');
    msg.id = 'bw-specials-msg';
    msg.style.textAlign = 'center';
    msg.style.marginTop = '.5rem';
    msg.style.color = '#666';

    // Assemble DOM
    form.appendChild(email);
    form.appendChild(submit);
    form.appendChild(msg);
    dialog.appendChild(close);
    dialog.appendChild(h3);
    dialog.appendChild(p);
    dialog.appendChild(form);
    modal.appendChild(dialog);
    container.appendChild(btn);
    container.appendChild(closeBtn);
    float.appendChild(container);
    document.body.appendChild(float);
    document.body.appendChild(modal);

    // Helpers
    function openModal() {
      modal.style.setProperty('display','block','important'); // beat any !important CSS
      modal.setAttribute('aria-hidden','false');
      setTimeout(() => email.focus(), 0);
    }
    function closeModal() {
      modal.style.setProperty('display','none','important');
      modal.setAttribute('aria-hidden','true');
    }

    // Events
    btn.addEventListener('click', openModal);
    close.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modal.style.display === 'block') closeModal(); });

    // Submit handler
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const value = (email.value || '').trim();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!value || !emailRegex.test(value)) {
        msg.textContent = 'Please enter a valid email.';
        msg.style.color = '#ef4444';
        return;
      }
      msg.textContent = 'One moment…';
      msg.style.color = '#666';
      try {
        const res = await fetch('/.netlify/functions/specials_signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: value })
        });
        if (!res.ok) throw new Error('Signup failed');
        // Redirect to specials page
        window.location.href = '/specials?joined=1';
      } catch (err) {
        console.error(err);
        msg.textContent = 'There was an issue. Please try again.';
        msg.style.color = '#ef4444';
      }
    });

    // Show after 7 seconds with fade-in effect
    setTimeout(() => {
      float.style.display = 'block';
      setTimeout(() => {
        float.style.opacity = '1';
      }, 50);
    }, 7000);

    // Debug beacon
    console.info('[Specials] Popup initialized - will show in 7 seconds');
  });
})();