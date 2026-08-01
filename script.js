document.addEventListener('DOMContentLoaded', ()=>{
  const welcomeScreen = document.getElementById('welcomeScreen');
  const enterBtn = document.getElementById('enterBtn');
  const appShell = document.getElementById('appShell');
  const buyBtn = document.getElementById('buyBtn');
  const userIdEl = document.getElementById('userId');
  const promoCodeEl = document.getElementById('promoCode');
  const packEl = document.getElementById('pack');
  const msg = document.getElementById('message');
  const tournamentBtn = document.getElementById('tournamentBtn');
  const tournamentPage = document.getElementById('tournamentPage');
  const tournamentUserIdEl = document.getElementById('tournamentUserId');
  const tournamentRegisterBtn = document.getElementById('tournamentRegisterBtn');
  const tournamentMessage = document.getElementById('tournamentMessage');
  const tournamentBackBtn = document.getElementById('tournamentBackBtn');

  const SPAM_COOLDOWN_SECONDS = 20;
  buyBtn.dataset.originalText = buyBtn.textContent;
  tournamentRegisterBtn.dataset.originalText = tournamentRegisterBtn.textContent;

  function show(text, isError){
    msg.textContent = text;
    msg.style.color = isError ? '#ffccd5' : '#d1fae5';
  }

  function startCooldown(button, duration = SPAM_COOLDOWN_SECONDS) {
    const originalText = button.dataset.originalText || button.textContent;
    let remaining = duration;
    button.disabled = true;
    button.textContent = `${originalText} (${remaining}s)`;

    const intervalId = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        clearInterval(intervalId);
        button.disabled = false;
        button.textContent = originalText;
      } else {
        button.textContent = `${originalText} (${remaining}s)`;
      }
    }, 1000);
  }

  enterBtn.addEventListener('click', ()=>{
    welcomeScreen.classList.add('hidden');
    appShell.classList.remove('hidden');
  });

  tournamentBtn.addEventListener('click', ()=>{
    appShell.classList.add('hidden');
    tournamentPage.classList.remove('hidden');
  });

  tournamentBackBtn.addEventListener('click', ()=>{
    tournamentPage.classList.add('hidden');
    appShell.classList.remove('hidden');
    tournamentMessage.textContent = '';
  });

  userIdEl.addEventListener('input', ()=>{
    userIdEl.value = userIdEl.value.replace(/\D/g, '').slice(0, 10);
  });

  buyBtn.addEventListener('click', async ()=>{
    const user_id = userIdEl.value.trim();
    const pack_id = packEl.value;
    const promo_code = promoCodeEl.value.trim().toUpperCase();

    if(user_id.length !== 10){
      show('ادخل UID صالح مكون من 10 أرقام.', true);
      userIdEl.focus();
      return;
    }

    buyBtn.disabled = true; show('جاري إرسال الطلب...');

    try{
      const res = await fetch('/purchase', {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body: JSON.stringify({user_id, pack_id, promo_code})
      });

      const data = await res.json();
      if(!res.ok){
        show(data.error || 'حدث خطأ', true);
      } else {
        const order = data.order;
        const priceText = order.free_offer ? 'مجانا' : `${order.price.toFixed(2)}$`;
        show(`نجاح! أمر الشحن: ${order.order_id} — ${order.gems} جواهر (${priceText})`);
      }
    }catch(err){
      show('فشل الاتصال بالخادم.', true);
    } finally {
      startCooldown(buyBtn);
    }
  });

  tournamentUserIdEl.addEventListener('input', ()=>{
    tournamentUserIdEl.value = tournamentUserIdEl.value.replace(/\D/g, '').slice(0, 10);
  });

  tournamentRegisterBtn.addEventListener('click', async ()=>{
    const uid = tournamentUserIdEl.value.trim();
    if(uid.length !== 10){
      tournamentMessage.textContent = 'ادخل UID صالح مكون من 10 أرقام.';
      tournamentMessage.style.color = '#ffccd5';
      tournamentUserIdEl.focus();
      return;
    }

    tournamentRegisterBtn.disabled = true;
    tournamentMessage.textContent = 'جاري التسجيل...';
    tournamentMessage.style.color = '#d1fae5';

    try{
      const res = await fetch('/tournament', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({user_id: uid})
      });

      const data = await res.json();
      if(!res.ok){
        tournamentMessage.textContent = data.error || 'خطأ في التسجيل';
        tournamentMessage.style.color = '#ffccd5';
      } else {
        tournamentMessage.textContent = `✓ ${data.message}\nرقم التسجيل: ${data.player.registration_id}`;
        tournamentMessage.style.color = '#d1fae5';
      }
    }catch(err){
      tournamentMessage.textContent = 'فشل الاتصال بالخادم';
      tournamentMessage.style.color = '#ffccd5';
    } finally {
      startCooldown(tournamentRegisterBtn);
    }
  });
});
