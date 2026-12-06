(() => {
  const root = document.getElementById('prototype');
  const screen = root.querySelector('.screen');
  const dock = root.querySelector('.dock');
  const dialog = root.querySelector('dialog');
  const dialogBody = root.querySelector('.dialog-body');
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const plans = {
    run: {
      title: 'Marathon build', week: 'Week 5 of 14', goal: 'Spring marathon', goalExample: 'Finish my first marathon', next: 'Marathon-pace run',
      details: '55 min · Warm up, then 3 × 8 min at marathon pace.',
      purpose: 'Practice settling into race effort.',
      sessions: [{ day: 'Tue', name: 'Easy run', minutes: 35, note: 'Done' }, { day: 'Thu', name: 'Marathon-pace run', minutes: 55, note: 'Key session' }, { day: 'Sun', name: 'Long run', minutes: 80 }],
      later: [
        { name: 'Easy run', minutes: 40 },
        { name: 'Marathon-pace run', minutes: 55, note: 'Key session' },
        { name: 'Long run', minutes: 80 }
      ],
      extra: { name: 'Recovery run', minutes: 25, position: 2 },
      time: '7:00 AM', target: 'Fri', targetTime: '7:00 AM',
      prompt: 'Can I move my pace run and keep Sunday’s long run?',
      proposed: 'Move the pace run to Friday', updated: 'Marathon-pace run',
      reason: 'Shorten the pace block to leave more recovery before Sunday’s long run.',
      revisedMinutes: 45, revised: 'Warm up, then 2 × 8 min at marathon pace.',
      metric: '35 min completed this week'
    },
    ride: {
      title: 'Cycling build', week: 'Week 3 of 8', goal: 'Spring cycling event', goalExample: 'Finish my first 100 km ride', next: 'Outdoor endurance ride',
      details: '90 min · Steady endurance effort.',
      purpose: 'Build time at a sustainable effort.',
      sessions: [{ day: 'Tue', name: 'Indoor intervals', minutes: 50, note: 'Done' }, { day: 'Sat', name: 'Outdoor endurance ride', minutes: 90, note: 'Key session' }, { day: 'Sun', name: 'Recovery spin', minutes: 30 }],
      later: [
        { name: 'Indoor intervals', minutes: 50 },
        { name: 'Outdoor endurance ride', minutes: 90, note: 'Key session' },
        { name: 'Recovery spin', minutes: 30 }
      ],
      extra: { name: 'Easy spin', minutes: 45, position: 1 },
      time: '9:00 AM', target: 'Sat', targetTime: '7:00 AM',
      prompt: 'Rain Saturday. Can I do this ride indoors at 7?',
      proposed: 'Ride indoors at 7:00 AM', updated: 'Indoor endurance ride',
      reason: 'A shorter trainer session keeps the endurance focus.',
      revisedMinutes: 60, revised: 'Steady endurance effort on the trainer.',
      metric: '50 min completed this week'
    }
  };
  const newState = () => ({
    demo: 'setup', page: 'welcome', tab: 'training', accountFlow: 'signup', health: false, activity: 'run',
    goal: '', date: '', goalDrafts: { run: { goal: '', date: '' }, ride: { goal: '', date: '' } },
    minutes: '60', days: ['Tue','Thu','Sat','Sun'],
    strength: { enabled:false, days:[], minutes:30, venue:'flexible', time:'' },
    existing: false, week: 0,
    detail: null, detailIndex: null, dayFilter: null, calendar: false, invite: false, changes: {}, selectedChange: null,
    environments: { run: {}, ride: {} }, currentSchedule: null, editingSchedule: false,
    sundayReview: null, planSynced: false, feedback: ''
  });
  let state = newState();
  const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const btn = (act, label, style = 'primary') => '<button type="button" class="'+style+'" data-act="'+act+'">'+label+'</button>';
  const heading = (title, description = '', step = '') => '<header>'+(step ? '<p class="phase">'+step+'</p>' : '')+'<h1>'+title+'</h1>'+(description ? '<p class="meta">'+description+'</p>' : '')+'</header>';
  const error = '<p class="error" role="alert" hidden></p>';
  const form = (action, elements, label) => '<form class="form" data-form="'+action+'">'+elements+error+'<button class="primary" type="submit">'+label+'</button></form>';
  const go = page => {
    state.page = page; state.feedback = ''; state.dayFilter = null;
    state.detail = null; state.detailIndex = null;
    render();
  };
  const model = () => plans[state.activity];
  const placeNames = { flexible: 'Flexible', indoor: 'Indoor', outdoor: 'Outdoor' };
  const strengthVenues = { flexible: 'Flexible', home: 'Home', gym: 'Gym' };
  const preferences = () => state.environments[state.activity];
  const schedule = () => ({ days:state.days, minutes:state.minutes, locations:{...preferences()}, strength:state.strength });

  function strengthFields() {
    const strength = state.strength;
    return '<fieldset class="strength-settings"><legend>Strength training</legend>'+
      '<label class="check"><input type="checkbox" name="strength-enabled" aria-controls="strength-options"'+(strength.enabled?' checked':'')+'> Include strength workouts</label>'+
      '<div class="form" id="strength-options"'+(strength.enabled?'':' hidden')+'>'+
      '<fieldset><legend>Strength days</legend><div class="days">'+days.map(day =>
        '<label><input type="checkbox" name="strength-day" value="'+day+'"'+(strength.days.includes(day)?' checked':'')+'>'+day+'</label>'
      ).join('')+'</div></fieldset>'+
      '<div class="field-grid"><label>Session length<select name="strength-minutes">'+[15,20,30,45,60].map(minutes =>
        '<option value="'+minutes+'"'+(strength.minutes===minutes?' selected':'')+'>'+minutes+' min</option>'
      ).join('')+'</select></label>'+
      '<label>Location<select name="strength-venue">'+Object.entries(strengthVenues).map(([value,label]) =>
        '<option value="'+value+'"'+(strength.venue===value?' selected':'')+'>'+label+'</option>'
      ).join('')+'</select></label></div>'+
      '<label>Preferred start time (optional)<input type="time" name="strength-time" value="'+strength.time+'"></label></div></fieldset>';
  }

  function locationFields(selected) {
    return selected.length ? '<fieldset><legend>Where do you prefer to train?</legend><div class="location-days">'+selected.map(day => {
      const current = preferences()[day] || 'flexible';
      return '<label><span>'+day+'</span><select name="location-'+day+'" aria-label="'+day+' training location">'+
        Object.entries(placeNames).map(([value,label]) =>
          '<option value="'+value+'"'+(current===value?' selected':'')+'>'+label+'</option>'
        ).join('')+'</select></label>';
    }).join('')+'</div><p class="meta">These choices carry into future weeks. Flexible leaves the choice to the plan.</p></fieldset>' : '';
  }

  function rememberGoal(form, activity = state.activity) {
    const { goal, date } = form.elements;
    state.goalDrafts[activity] = { goal: goal.value, date: date.value };
  }

  function startSample(activity, demo = activity) {
    state = { ...newState(), demo, page:'app', activity, existing:true, calendar:true, invite:activity==='ride', planSynced:true, days:plans[activity].sessions.map(x => x.day) };
    state.currentSchedule = schedule();
    render();
  }

  function render() {
    root.querySelectorAll('[data-demo]').forEach(button => button.setAttribute('aria-pressed', button.dataset.demo === state.demo));
    root.querySelectorAll('[data-tab]').forEach(button => button.dataset.tab === state.tab ? button.setAttribute('aria-current','page') : button.removeAttribute('aria-current'));
    dock.hidden = state.page !== 'app';
    switch (state.page) {
      case 'welcome':
        screen.innerHTML = '<div class="hero"><span class="phase">Training</span><h1>Build on the workouts you’ve done.</h1><p>Plan your running or cycling week and adjust it with Ask Coach.</p></div><div class="flow-actions">'+btn('signup','Sign up with Google')+btn('login','Log in with Google','secondary')+'</div><p class="meta">Use a fictional account to try the full flow.</p>';
        break;
      case 'account':
        screen.innerHTML = btn('welcome','‹ Back','back')+heading(state.accountFlow==='signup'?'Create your account':'Welcome back','Choose the demo account to continue.')+'<div class="block"><h2>Alex Taylor</h2><p class="meta">alex@example.com</p></div>'+btn('authenticate','Continue as Alex')+'<p class="meta">This preview never opens Google or asks for credentials.</p>';
        break;
      case 'restore':
        screen.innerHTML = btn('account','‹ Back','back')+heading('Restore your training plan','Found a saved plan in My Drive › Pulse Trail.')+
          '<div class="block"><h2>Spring marathon</h2><p class="meta">Saved plan, training goal, and calendar links</p></div>'+
          btn('restore','Restore demo plan')+'<p class="meta">Apple Health access is set up separately on this iPhone.</p>';
        break;
      case 'health':
        screen.innerHTML = btn('account','‹ Back','back')+heading('Start from recent activity','Use the last four weeks of Apple Health workouts as your starting point.','Activity')+
          '<div class="block"><h2>Workouts only</h2><p class="meta">Sport, date, duration, and distance when available.</p></div>'+
          '<div class="flow-actions">'+btn('health-permission','Connect Apple Health')+btn('manual','Continue without Apple Health','secondary')+'</div>';
        break;
      case 'scan':
        screen.innerHTML = heading('Reading recent workouts','Review what we found before using it in your plan.','Activity')+'<div class="block"><h2>Looking back four weeks</h2><div class="progress-track"><span style="width:70%"></span></div></div>'+btn('review','See sample activity');
        break;
      case 'review':
        screen.innerHTML = btn('health','‹ Back','back')+heading('Review your activity','Here’s what the sample history shows.','Activity')+
          '<div class="split"><div class="block"><strong>3 runs</strong><p class="meta">Typical week</p></div><div class="block"><strong>2 rides</strong><p class="meta">Indoor and outdoor</p></div></div>'+
          btn('goal','Set my goal');
        break;
      case 'goal': {
        const draft = state.goalDrafts[state.activity];
        screen.innerHTML = btn(state.health?'review':'health','‹ Back','back')+heading('What are you training for?','A race, a ride, or a fitness goal all work.','Goal')+
          form('goal','<label>Sport<select name="activity"><option value="run"'+(state.activity==='run'?' selected':'')+'>Running</option><option value="ride"'+(state.activity==='ride'?' selected':'')+'>Cycling</option></select></label>'+
          '<label>Goal<input name="goal" value="'+escape(draft.goal)+'" placeholder="'+model().goalExample+'" maxlength="70" required></label>'+
          '<label>Target date (optional)<input name="date" type="date" value="'+escape(draft.date)+'"></label>','Set my availability');
        break;
      }
      case 'availability':
        screen.innerHTML = btn(state.editingSchedule?'cancel-schedule':'goal','‹ Back','back')+
          heading('When can you train?',state.editingSchedule?'Choose your schedule for future weeks.':'Tap the days to adjust your first week.','Schedule')+
          form('availability','<fieldset><legend>Training days</legend><div class="days">'+days.map(day => '<label><input type="checkbox" name="day" value="'+day+'"'+(state.days.includes(day)?' checked':'')+'>'+day+'</label>').join('')+'</div><p class="meta" data-day-count aria-live="polite">'+state.days.length+' selected</p></fieldset>'+
          '<div data-day-locations>'+locationFields(state.days)+'</div>'+
          '<label>Typical session length<select name="minutes" aria-describedby="session-length-help">'+['30','45','60','90'].map(value => '<option value="'+value+'"'+(state.minutes===value?' selected':'')+'>'+value+' minutes</option>').join('')+'</select></label>'+
          '<p class="meta" id="session-length-help">Recovery sessions are shorter. Longer workouts can exceed this time.</p>'+
          strengthFields(),state.editingSchedule?'Save preferences':'Preview my week');
        break;
      case 'draft':
        screen.innerHTML = btn('availability','‹ Back','back')+heading('Review your draft',escape(state.goal)+(state.date?' · Goal date '+escape(state.date):''),'Plan')+
          weekOverview(scheduledSessions())+workoutDetail()+workoutList()+
          '<div class="flow-actions">'+btn('calendar','Approve and plan calendar')+btn('availability','Edit availability','secondary')+'</div>';
        break;
      case 'calendar':
        screen.innerHTML = btn('draft','‹ Back','back')+heading('Put it on your calendar','Preview workout blocks on your personal calendar.','Calendar')+
          '<div class="block"><h2>Calendar preview</h2><ul class="sessions">'+sessionRows()+'</ul></div>'+
          form('calendar','<div class="block form"><label class="check"><input type="checkbox" name="calendar" checked> Add workouts to my personal Google Calendar</label><label class="check"><input type="checkbox" name="invite"> Also invite my work calendar to the time blocks</label></div>','Open my plan')+
          btn('finish','Skip calendar setup','secondary');
        break;
      case 'app': renderApp(); break;
    }
  }

  function sessions(week = state.week) {
    const plan = model();
    const settings = week===0 && state.currentSchedule ? state.currentSchedule : schedule();
    const workouts = [...plan.later];
    if (settings.days.length >= 4) workouts.splice(plan.extra.position, 0, plan.extra);
    const rows = state.existing && week===0 ? plan.sessions : settings.days.map((day,index) => {
      const workout = workouts[index % workouts.length];
      return {
        day, name:workout.name, note:workout.note,
        minutes:Math.round(workout.minutes * Number(settings.minutes) / 300) * 5
      };
    });
    const endurance = rows.map((row,index) => {
      const inferred = /indoor|spin/i.test(row.name) ? 'indoor' : 'outdoor';
      const preference = settings.locations[row.day];
      const environment = row.note!=='Done' && preference && preference!=='flexible' ? preference : inferred;
      const name = row.name.replace(/^(Indoor|Outdoor) /, placeNames[environment]+' ');
      const blocks = state.existing && week===0 && state.activity==='run' && row.note==='Key session'
        ? paceBlocks(row.minutes,3) : undefined;
      return {...row, index, name, environment, blocks};
    });
    const strength = settings.strength;
    if (!strength.enabled) return endurance;
    return endurance.concat(strength.days.map((day,index) => ({
      index:endurance.length+index, day, name:'Strength training', minutes:strength.minutes,
      venue:strength.venue, time:strength.time, strength:true
    })));
  }

  function keyIndex(rows) {
    const index = rows.findIndex(row => row.note==='Key session');
    return index<0 ? 0 : index;
  }

  function scheduledSessions(week = state.week) {
    const rows = sessions(week);
    const review = week===1 && state.sundayReview?.approved && state.sundayReview.change;
    if (review) {
      const row = rows.find(row => row.index===review.index && row.day===review.day && row.name===review.name);
      if (row) Object.assign(row,{ minutes:review.minutes, time:review.time, blocks:undefined, note:'Sunday update' });
    }
    const change = state.changes[week];
    if (change) {
      rows.splice(change.index, 1, {
        index:change.index, day:change.target, name:change.name,
        minutes:change.minutes, environment:change.environment, venue:change.venue, time:change.strength?change.time:'',
        strength:change.strength, blocks:change.blocks, note:'Updated'
      });
    }
    rows.sort((a,b) => days.indexOf(a.day)-days.indexOf(b.day));
    return rows;
  }

  function sessionRows(rows = scheduledSessions(), visual = false) {
    return rows.map(row => '<li'+(visual?' class="workout-card'+(state.detailIndex===row.index?' active-workout':'')+'"':'')+'><span class="day">'+row.day+'</span>'+
      '<div>'+(visual ? '<button data-detail="'+row.index+'" aria-expanded="'+(state.detailIndex===row.index)+'"><strong>'+row.name+'</strong></button>' : '<strong>'+row.name+'</strong>')+
      sessionLocation(row)+(visual ? workoutProfile(profileBlocks(row)):'')+'</div>'+
      '<span class="session-meta"><span class="duration">'+row.minutes+' min</span>'+
      (row.note ? '<span class="tag '+(row.note==='Done'?'complete':row.note==='Key session'?'key':'')+'">'+row.note+'</span>' : '')+'</span></li>').join('');
  }

  function sessionLocation(row) {
    const location = row.strength
      ? strengthVenues[row.venue]+(row.time?' · '+row.time:'')
      : placeNames[row.environment];
    if (!row.strength && row.time) return '<p class="meta location-label">'+location+' · '+row.time+'</p>';
    return row.name.startsWith(location+' ') ? '' : '<p class="meta location-label">'+location+'</p>';
  }

  const dayNames = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
  const minutesTotal = rows => rows.reduce((total,row) => total+row.minutes, 0);
  const timeLabel = minutes => minutes < 60 ? minutes+' min' : Math.floor(minutes/60)+'h'+(minutes%60 ? ' '+minutes%60+'m' : '');

  function weekOverview(rows) {
    const loads = days.map(day => {
      const daily = rows.filter(row => row.day===day);
      return { planned:minutesTotal(daily), done:minutesTotal(daily.filter(row => row.note==='Done')) };
    });
    const max = Math.max(1,...loads.map(day => day.planned));
    const completed = rows.filter(row => row.note==='Done');
    return '<section class="week-load" aria-label="Weekly training time"><div class="load-head">'+
      '<div><p class="meta">Planned time</p><strong>'+timeLabel(minutesTotal(rows))+'</strong></div>'+
      '<div><p class="meta">Completed</p><strong>'+timeLabel(minutesTotal(completed))+'</strong></div></div>'+
      '<p class="meta">'+rows.length+(rows.length===1?' training session':' training sessions')+'</p>'+
      '<div class="load-days" role="group" aria-label="Filter workouts by day">'+loads.map(({planned,done},index) => {
        const label = dayNames[index]+(planned?', '+planned+' minutes planned, '+done+' completed':', rest day');
        return '<button class="load-day" data-filter-day="'+days[index]+'" aria-label="'+label+'" aria-pressed="'+(state.dayFilter===days[index])+'">'+
          '<span class="load-value" aria-hidden="true">'+(planned?planned:'–')+'</span>'+
          '<span class="load-track" aria-hidden="true"><span class="load-fill" style="height:'+(planned/max*100)+'%">'+
          '<span class="load-done" style="height:'+(planned?done/planned*100:0)+'%"></span></span></span>'+
          '<span class="load-label" aria-hidden="true">'+days[index].slice(0,1)+'</span></button>';
      }).join('')+'</div><div class="load-legend"><span>Minutes</span><span class="plan-key">Planned</span><span class="done-key">Completed</span></div></section>';
  }

  const zwiftBlocks = [
    { label:'Warm-up', minutes:10, effort:'easy' },
    { label:'Steady endurance', minutes:40, effort:'steady' },
    { label:'Cool-down', minutes:10, effort:'easy' }
  ];

  function paceBlocks(minutes, repetitions) {
    const remaining = minutes-repetitions*8-(repetitions-1)*4;
    const warmup = Math.floor(remaining/2);
    const blocks = [{ label:'Warm-up', minutes:warmup, effort:'easy' }];
    for (let index = 0; index < repetitions; index++) {
      if (index>0) blocks.push({ label:'Easy recovery', minutes:4, effort:'easy' });
      blocks.push({ label:'Marathon pace', minutes:8, effort:'hard' });
    }
    blocks.push({ label:'Cool-down', minutes:remaining-warmup, effort:'easy' });
    return blocks;
  }

  function profileBlocks(row) {
    if (row.blocks) return row.blocks;
    if (row.strength) return [
      { label:'Strength work', minutes:row.minutes, effort:'strength' }
    ];
    const warmup = Math.max(1,Math.floor(row.minutes/6));
    if (/interval|marathon-pace/i.test(row.name)) {
      const main = row.minutes-2*warmup;
      const repeat = Math.floor(main/5);
      return [
        { label:'Warm-up', minutes:warmup, effort:'easy' },
        { label:'Work interval', minutes:repeat, effort:'hard' },
        { label:'Recovery', minutes:repeat, effort:'easy' },
        { label:'Work interval', minutes:repeat, effort:'hard' },
        { label:'Recovery', minutes:repeat, effort:'easy' },
        { label:'Work interval', minutes:main-4*repeat, effort:'hard' },
        { label:'Cool-down', minutes:warmup, effort:'easy' }
      ];
    }
    const easy = /easy|recovery/i.test(row.name);
    return [
      { label:'Warm-up', minutes:warmup, effort:'easy' },
      { label:easy?'Easy effort':'Steady effort', minutes:row.minutes-2*warmup, effort:easy?'easy':'steady' },
      { label:'Cool-down', minutes:warmup, effort:'easy' }
    ];
  }

  function workoutProfile(blocks, expanded = false) {
    const summary = blocks.map(block => block.label+' '+block.minutes+' minutes').join(', ');
    return '<div class="workout-profile'+(expanded?' profile-expanded':'')+'" role="img" aria-label="'+summary+'">'+
      blocks.map(block => '<span aria-hidden="true" class="effort-'+block.effort+'" style="flex-grow:'+block.minutes+'"></span>').join('')+'</div>';
  }

  function workoutList(title = 'Workouts') {
    const rows = scheduledSessions().filter(row => state.dayFilter===null || state.dayFilter===row.day);
    return '<section><div class="section-head"><h2>'+title+'</h2>'+
      (state.dayFilter ? btn('clear-day','Show all days','back') : '')+'</div>'+
      (rows.length ? '<ul class="sessions workout-cards">'+sessionRows(rows,true)+'</ul>' : '<p class="copy">'+state.dayFilter+' is a rest day.</p>')+'</section>';
  }

  function workoutDetail() {
    const row = scheduledSessions().find(row => row.index===state.detailIndex);
    if (!row) return '';
    const blocks = profileBlocks(row);
    const steps = blocks.map(block => '<li>'+block.label+' · '+block.minutes+' min</li>').join('');
    return '<section class="block workout-detail" aria-label="Workout details"><div class="section-head"><h2>'+row.name+'</h2>'+
      btn('clear-detail','Close details','back')+'</div><p class="meta">'+row.minutes+' min · '+row.day+'</p>'+
      workoutProfile(blocks,true)+'<ol class="profile-steps">'+steps+'</ol></section>';
  }

  function sundayReviewCard() {
    const status = state.sundayReview?.approved ? 'Next week approved' : state.sundayReview ? 'Original week kept' : 'Review next week';
    return '<section class="block sunday-review"><div class="section-head"><h2>'+status+'</h2><span>Weekly review</span></div>'+
      '<p class="meta">Sunday at 6:00 PM · Local time</p>'+
      '<p class="copy">Review suggestions based on completed workouts, availability, and preferences.</p>'+
      btn('sunday-review',state.sundayReview?'View Sunday review':'Preview Sunday review','secondary')+'</section>';
  }

  function reviewSuggestion() {
    const next = scheduledSessions(1);
    // The sample calendar has a conflict on one weekday. Leave the weekend and strength blocks in place.
    const row = next.find(row => !row.strength && !['Sat','Sun'].includes(row.day) && row.minutes>20);
    return row ? {
      index:row.index, day:row.day, name:row.name, previousMinutes:row.minutes,
      minutes:row.minutes-10, previousTime:row.time || '6:30 PM', time:'7:15 PM'
    } : null;
  }

  function showSundayReview() {
    const current = scheduledSessions(0);
    const completed = current.filter(row => row.note==='Done').length;
    const change = state.sundayReview ? state.sundayReview.change : reviewSuggestion();
    const summary = '<p class="copy">This week: '+completed+' of '+current.length+
      ' sessions marked complete in the demo. Using your saved training days and preferences.</p>';
    const proposal = change ? '<div class="block proposal"><h2>'+change.day+' · '+change.name+'</h2>'+
      '<p>'+change.previousTime+' · '+change.previousMinutes+' min → '+change.time+' · '+change.minutes+' min</p>'+
      '<p class="meta">A sample calendar conflict leaves a shorter slot that evening.</p></div>' :
      '<div class="block proposal"><h2>Keep next week as planned</h2><p>No adjustments suggested for this schedule.</p></div>';
    const calendar = state.calendar && change ? '<p class="meta">Personal calendar · Update the linked workout block'+
      (state.invite?' and keep the work invite.':'.')+'</p>' : '';
    const actions = state.sundayReview?.approved ? btn('close','Done') :
      '<div class="actions">'+btn('keep-sunday','Keep original week','secondary')+btn('approve-sunday','Approve next week')+'</div>';
    showDialog('Sunday review',summary+proposal+calendar+actions,'Next week · Sunday at 6:00 PM');
  }

  function renderApp() {
    const p = model();
    const feedback = state.feedback ? '<p class="success-note" role="status">'+state.feedback+'</p>' : '';
    if (state.tab==='sync') {
      const planStatus = state.planSynced
        ? '<p class="meta complete">Backed up to Google Drive</p>'
        : '<p class="meta">Saved on this device · Waiting to sync</p>';
      screen.innerHTML = heading('Sync','Backups in My Drive › Pulse Trail')+
        '<div class="block"><h2>Training plan</h2>'+planStatus+
        '<p class="meta">Sign in with the same Google account after reinstalling to restore your last synced plan.</p></div>'+
        '<div class="block"><h2>Apple Health backup</h2><p class="meta">Workouts, activity, and sleep</p></div>'+
        btn('sync','Sync now')+feedback;
      return;
    }
    if (state.tab==='progress') {
      const rows = scheduledSessions();
      const done = rows.filter(row => row.note==='Done').length;
      const total = rows.length;
      screen.innerHTML = heading('Progress',escape(state.goal || p.title))+'<div class="block"><h2>'+done+' of '+total+' sessions complete</h2><p class="meta">'+
        (done?timeLabel(minutesTotal(rows.filter(row => row.note==='Done')))+' completed this week':'Completed workouts will appear here.')+
        '</p></div>'+weekOverview(rows)+workoutDetail()+workoutList('This week');
      return;
    }
    const rows = sessions();
    const change = state.changes[state.week];
    const first = state.existing && state.week===0 ? rows[keyIndex(rows)] : scheduledSessions()[0];
    const next = change ? change.name : first.name;
    const nextDay = change ? change.target+(change.time?' · '+change.time:'') : first.day+(first.time?' · '+first.time:state.existing?' · '+p.time:'');
    const desc = change ? change.detail : state.existing && state.week===0 ? p.details :
      first.minutes+' min · '+(first.strength?strengthVenues[first.venue]:placeNames[first.environment]);
    const strengthCount = rows.filter(row => row.strength).length;
    const recurring = state.week ? Object.entries(preferences()).filter(([day,place]) => state.days.includes(day) && place!=='flexible') : [];
    screen.innerHTML = heading(escape(state.goal || p.title),(state.existing?p.week:'Week 1')+' · '+(rows.length-strengthCount)+' '+(state.activity==='ride'?'rides':'runs')+(strengthCount?' · '+strengthCount+' strength':''))+
      '<div class="section-head"><h2>Training week</h2><div class="week-buttons"><button data-week="0" aria-pressed="'+(state.week===0)+'">This week</button><button data-week="1" aria-pressed="'+(state.week===1)+'">Next week</button></div></div>'+
      sundayReviewCard()+
      (recurring.length ? '<p class="meta">Using your preferences: '+recurring.map(([day,place]) => placeNames[place]+' on '+day).join(', ')+'.</p>' : '')+
      weekOverview(scheduledSessions())+
      '<div class="next"><div class="next-top"><span>'+(state.week?'First planned workout':'Next workout')+'</span><span>'+nextDay+'</span></div><button class="open-workout" data-act="next" data-next-id="'+(change?.index ?? first.index)+'"><strong>'+next+'</strong><p>'+desc+'</p></button>'+
      workoutProfile(profileBlocks(change || first),true)+'</div>'+feedback+workoutDetail()+workoutList()+
      (state.week?btn('edit-schedule','Edit training preferences','back'):'')+
      (state.calendar ? '<p class="selected-scope">Personal calendar'+(state.invite?' · Work invite enabled':'')+'</p>' : btn('calendar-settings','Connect demo calendar','secondary'));
  }

  function showDialog(title, body, subtitle = '') {
    dialogBody.innerHTML = '<div class="coach-title"><div><h2 id="dialog-title">'+title+'</h2>'+(subtitle?'<p class="meta">'+subtitle+'</p>':'')+'</div>'+btn('close','×','close').replace('<button','<button aria-label="Close dialog"')+'</div>'+body;
    if (!dialog.open) dialog.showModal();
  }

  function coach() {
    const plan = model();
    const context = state.detail || (state.tab==='training'?(state.week?'Next week':'This week'):'Your training plan');
    showDialog('Ask Coach', form('ask','<label>How can I help?<input name="request" placeholder="Ask about your plan…" maxlength="160" required></label>','Preview a change')+
      btn('suggest',plan.prompt,'secondary')+'<p class="meta">This demo shows a scripted workout change.</p>',context);
  }

  function propose(question) {
    const p = model();
    const rows = sessions();
    const requestedIndex = scheduledSessions().find(row => row.index===state.detailIndex && row.note!=='Done')?.index ?? -1;
    const scoped = requestedIndex>=0 && requestedIndex!==keyIndex(rows);
    const index = requestedIndex>=0 ? requestedIndex : keyIndex(rows);
    const row = rows[index];
    if (row.strength) {
      const target = days[(days.indexOf(row.day)+1)%days.length];
      const detail = row.minutes+' min · '+strengthVenues[row.venue];
      state.selectedChange = { index, target, time:row.time, name:row.name, minutes:row.minutes, detail,
        strength:true, venue:row.venue };
      showDialog('Review plan change','<p class="message">'+escape(question)+'</p><div class="block proposal"><h2>Move strength training to '+target+'</h2><p>'+detail+'</p>'+
        '<p class="calendar">'+row.day+' → '+target+(row.time?' · '+row.time:'')+'</p></div>'+
        '<div class="actions">'+btn('close','Keep current plan','secondary')+btn('apply','Apply to plan')+'</div>',row.name);
      return;
    }
    const target = state.activity==='ride' ? row.day : p.target;
    const name = scoped && state.activity==='run' ? row.name : p.updated;
    const minutes = scoped && state.activity==='run' ? row.minutes : p.revisedMinutes;
    const detail = minutes+' min · '+(scoped && state.activity==='run' ? 'Keep the planned effort.' : p.revised);
    const proposed = scoped && state.activity==='run' ? 'Move '+row.name.toLowerCase()+' to Friday' : p.proposed;
    const environment = state.activity==='ride' ? 'indoor' : row.environment;
    const repeat = state.activity==='ride' && Object.entries(state.changes).some(([week,change]) =>
      Number(week)!==state.week && change.target===target && change.environment===environment);
    const blocks = state.activity==='ride' ? zwiftBlocks : scoped ? profileBlocks(row) : paceBlocks(minutes,2);
    state.selectedChange = { index, target, time:p.targetTime, name, minutes, detail, environment, blocks };
    showDialog('Review plan change','<p class="message">'+escape(question)+'</p><div class="block proposal"><h2>'+proposed+'</h2><p>'+detail+'</p><p class="meta">'+(scoped && state.activity==='run' ? 'Keep the focus of the session as planned.' : p.reason)+'</p>'+
      '<p class="calendar"><strong>'+(state.calendar?'Calendar update':'Schedule update')+'</strong><br>'+row.day+' · '+p.time+' → '+target+' · '+p.targetTime+'</p></div>'+
      (state.activity==='ride'?'<label class="check"><input name="remember-location" type="checkbox">'+
        (repeat?'You’ve switched this ride indoors before. ':'')+'Prefer indoor on '+target+' for future weeks</label>':'')+
      '<div class="actions">'+btn('close','Keep current plan','secondary')+btn('apply','Apply to plan')+'</div>',state.detail || (state.week?'Next week':'This week'));
  }

  function finish() {
    state.currentSchedule ??= schedule();
    state.tab='training'; state.week=0; go('app');
  }

  root.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.demo) {
      if (button.dataset.demo==='setup') { state=newState(); render(); }
      else startSample(button.dataset.demo);
      return;
    }
    if (button.dataset.tab) { state.tab=button.dataset.tab; state.detail=null; state.detailIndex=null; state.dayFilter=null; state.week=0; state.feedback=''; render(); return; }
    if (button.dataset.week) { state.week=Number(button.dataset.week); state.detail=null; state.detailIndex=null; state.dayFilter=null; render(); return; }
    if (button.dataset.filterDay) { state.dayFilter=state.dayFilter===button.dataset.filterDay ? null : button.dataset.filterDay; state.detail=null; state.detailIndex=null; render(); return; }
    if (button.dataset.detail) { state.detail=button.textContent; state.detailIndex=Number(button.dataset.detail); render(); return; }
    switch (button.dataset.act) {
      case 'signup': state.accountFlow='signup'; go('account'); break;
      case 'login': state.accountFlow='login'; go('account'); break;
      case 'welcome': case 'account': case 'health': case 'review': case 'goal': case 'availability': case 'draft': case 'calendar':
        go(button.dataset.act); break;
      case 'authenticate':
        if (state.accountFlow==='login') go('restore');
        else go('health');
        break;
      case 'restore': startSample('run','setup'); break;
      case 'health-permission':
        showDialog('Allow workout access?','<p class="copy">Pulse Trail would read recent workouts to personalize your draft.</p><div class="actions">'+btn('deny','Don’t allow','secondary')+btn('allow','Allow in demo')+'</div>','Apple Health');
        break;
      case 'deny': dialog.close(); state.health=false; go('goal'); break;
      case 'allow': dialog.close(); state.health=true; go('scan'); break;
      case 'manual': state.health=false; go('goal'); break;
      case 'finish': state.calendar=false; state.invite=false; finish(); break;
      case 'edit-schedule': state.editingSchedule=true; go('availability'); break;
      case 'cancel-schedule': state.editingSchedule=false; go('app'); break;
      case 'calendar-settings':
        showDialog('Calendar settings',form('calendar','<label class="check"><input type="checkbox" name="calendar" checked> Add workouts to my personal Google Calendar</label><label class="check"><input type="checkbox" name="invite"> Invite my work calendar</label>','Save demo settings'));
        break;
      case 'next': state.detail=button.querySelector('strong').textContent; state.detailIndex=Number(button.dataset.nextId); render(); break;
      case 'clear-day': state.dayFilter=null; render(); break;
      case 'clear-detail': state.detail=null; state.detailIndex=null; render(); break;
      case 'sunday-review': showSundayReview(); break;
      case 'keep-sunday':
      case 'approve-sunday': {
        const approved = button.dataset.act==='approve-sunday';
        const change = state.sundayReview ? state.sundayReview.change : reviewSuggestion();
        state.sundayReview = { approved, change };
        state.week=1; state.detail=null; state.detailIndex=null; state.dayFilter=null;
        if (approved) state.planSynced=false;
        state.feedback = approved ? (state.calendar && change?'Next week approved · Calendar update simulated':'Next week approved') : 'Original week kept';
        dialog.close();
        render();
        break;
      }
      case 'coach': coach(); break;
      case 'close': dialog.close(); break;
      case 'suggest': propose(model().prompt); break;
      case 'apply':
        state.changes[state.week]=state.selectedChange;
        if (dialogBody.querySelector('[name="remember-location"]')?.checked) {
          preferences()[state.selectedChange.target]=state.selectedChange.environment;
        }
        state.tab='training'; state.detail=null; state.detailIndex=null;
        state.planSynced=false;
        state.feedback=state.calendar?'Plan saved · Linked calendar update simulated':'Plan saved';
        render();
        showDialog('Plan updated','<p class="copy">'+state.selectedChange.name+' · '+state.selectedChange.target+(state.selectedChange.time?' at '+state.selectedChange.time:'')+'</p>'+
          '<div class="actions">'+(state.activity==='ride' && !state.selectedChange.strength?btn('zwift','Preview Zwift workout','secondary'):'')+btn('close','Done')+'</div>');
        break;
      case 'zwift':
        showDialog('Zwift workout','<div class="block proposal"><h2>Indoor endurance ride</h2>'+workoutProfile(zwiftBlocks,true)+
          zwiftBlocks.map(block => '<p>'+block.minutes+' min · '+block.label+'</p>').join('')+'</div>'+btn('download','Download sample .zwo')+btn('close','Done','secondary'));
        break;
      case 'download': {
        const workout = '<workout_file><author>Pulse Trail demo</author><name>Indoor endurance ride</name><description>Fictional prototype workout</description><sportType>bike</sportType><workout><Warmup Duration="600" PowerLow="0.35" PowerHigh="0.55"/><SteadyState Duration="2400" Power="0.6"/><Cooldown Duration="600" PowerLow="0.55" PowerHigh="0.35"/></workout></workout_file>';
        const href = URL.createObjectURL(new Blob([workout], {type:'application/xml'}));
        const anchor = document.createElement('a');
        anchor.href = href;
        anchor.download = 'pulse-trail-demo-endurance.zwo';
        anchor.click();
        setTimeout(() => URL.revokeObjectURL(href), 1000);
        break;
      }
      case 'sync': state.planSynced=true; state.feedback='Demo sync complete'; render(); break;
    }
  });

  root.addEventListener('input', event => {
    if (event.target.matches('[data-form="goal"] [name="goal"], [data-form="goal"] [name="date"]')) {
      rememberGoal(event.target.form);
    }
  });

  root.addEventListener('change', event => {
    if (event.target.matches('[name="strength-enabled"]')) {
      event.target.form.querySelector('#strength-options').hidden = !event.target.checked;
      return;
    }
    if (event.target.matches('[data-form="availability"] [name="day"]')) {
      const form = event.target.form;
      const selected = [...form.querySelectorAll('[name="day"]:checked')].map(input => input.value);
      const locations = form.querySelector('[data-day-locations]');
      const current = new Map([...locations.querySelectorAll('select')].map(select => [select.name, select.value]));
      form.querySelector('[data-day-count]').textContent = selected.length+' selected';
      locations.innerHTML = locationFields(selected);
      for (const select of locations.querySelectorAll('select')) {
        if (current.has(select.name)) select.value = current.get(select.name);
      }
      return;
    }
    if (!event.target.matches('[data-form="goal"] [name="activity"]')) return;
    const form = event.target.form;
    rememberGoal(form);
    state.activity = event.target.value;
    const draft = state.goalDrafts[state.activity];
    form.elements.goal.placeholder = model().goalExample;
    form.elements.goal.value = draft.goal;
    form.elements.date.value = draft.date;
  });

  root.addEventListener('submit', event => {
    event.preventDefault();
    const fields = new FormData(event.target);
    switch (event.target.dataset.form) {
      case 'goal':
        state.activity=fields.get('activity');
        rememberGoal(event.target);
        state.goal=fields.get('goal').trim();
        state.date=fields.get('date');
        go('availability');
        break;
      case 'availability': {
        const selected = fields.getAll('day');
        const strength = {
          enabled:fields.has('strength-enabled'), days:fields.getAll('strength-day'),
          minutes:Number(fields.get('strength-minutes')), venue:fields.get('strength-venue'),
          time:fields.get('strength-time')
        };
        if (selected.length===0 || (strength.enabled && strength.days.length===0)) {
          const message = event.target.querySelector('.error');
          message.textContent=selected.length===0?'Choose at least one training day.':'Choose at least one strength day, or turn off strength training.';
          message.hidden=false;
          return;
        }
        state.days=selected;
        state.minutes=fields.get('minutes');
        state.strength=strength;
        for (const day of selected) preferences()[day]=fields.get('location-'+day);
        if (state.editingSchedule) {
          state.editingSchedule=false;
          state.planSynced=false;
          go('app');
        } else {
          go('draft');
        }
        break;
      }
      case 'calendar':
        state.calendar=fields.has('calendar'); state.invite=state.calendar && fields.has('invite');
        if (dialog.open) dialog.close();
        finish();
        break;
      case 'ask': propose(fields.get('request').trim()); break;
    }
  });
  render();
})();
