// Fixed examples for November 20 to 22, 2026. Each flight uses the two airports' local clocks.
(() => {
  const sample = document.getElementById('sample-trip');
  const picker = sample.querySelector('.route-picker');
  const summary = sample.querySelector('.flight-summary');
  const panels = [...sample.querySelectorAll('.day-panel')];
  const flights = {
    'new-york': {
      from: 'Los Angeles', to: 'New York', depart: '5:00 PM', arrive: '1:15 AM', duration: '5h 15m'
    },
    london: {
      from: 'Los Angeles', to: 'London', depart: '5:00 PM', arrive: '11:30 AM', duration: '10h 30m',
      before: [
        ['4:00 PM', 'Final practice in Los Angeles.'],
        ['7:00 PM', 'Team dinner.', 'The team confirms Sunday’s hotel transfer.'],
        ['10:00 PM', 'Sleep window until 6:00 AM Saturday.']
      ],
      travel: [
        ['2:00 PM', 'Check in at the airport.'],
        ['5:00 PM', 'Take off for London.', 'It’s already 1:00 AM Sunday in London.'],
        ['7:00 PM', 'In-flight rest.', 'It’s 3:00 AM in London.']
      ],
      after: [
        ['11:30 AM', 'Land in London.', 'It’s 3:30 AM Sunday in Los Angeles.'],
        ['2:00 PM', 'Daylight walk with the team.'],
        ['9:30 PM', 'Sleep window until 5:30 AM Monday.']
      ]
    },
    tokyo: {
      from: 'Los Angeles', to: 'Tokyo', depart: '11:00 AM', arrive: '4:15 PM', duration: '12h 15m',
      before: [
        ['3:30 PM', 'Team practice ends.'],
        ['6:00 PM', 'Pack for an early bus.', 'The hotel booking in Tokyo starts on Sunday.'],
        ['9:30 PM', 'Sleep window until 5:30 AM Saturday.']
      ],
      travel: [
        ['7:00 AM', 'Team bus to the airport.'],
        ['11:00 AM', 'Take off for Tokyo.', 'It’s already 4:00 AM Sunday in Tokyo.'],
        ['7:00 PM', 'Lunch on the plane.', 'It’s noon Sunday in Tokyo.']
      ],
      after: [
        ['4:15 PM', 'Land in Tokyo.', 'It’s still 11:15 PM Saturday in Los Angeles.'],
        ['6:30 PM', 'Team dinner at the hotel.'],
        ['10:00 PM', 'Sleep window until 6:00 AM Monday.']
      ]
    },
    paris: {
      from: 'New York', to: 'Paris', depart: '7:00 PM', arrive: '8:30 AM', duration: '7h 30m',
      before: [
        ['5:00 PM', 'Team meeting after practice.'],
        ['6:30 PM', 'Check the arrival schedule.', 'The team has a morning bus and an afternoon practice in Paris.'],
        ['10:30 PM', 'Sleep window until 6:30 AM Saturday.']
      ],
      travel: [
        ['4:00 PM', 'Meet at the airport.'],
        ['7:00 PM', 'Take off for Paris.', 'It’s already 1:00 AM Sunday in Paris.'],
        ['9:00 PM', 'In-flight rest.', 'It’s 3:00 AM in Paris.']
      ],
      after: [
        ['8:30 AM', 'Land in Paris.', 'It’s 2:30 AM Sunday in New York.'],
        ['10:00 AM', 'Bus to the hotel.'],
        ['3:00 PM', 'Outdoor practice in daylight.'],
        ['10:00 PM', 'Sleep window until 6:00 AM Monday.']
      ]
    }
  };

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function airport(action, place, time, date) {
    const stop = element('p');
    stop.append(element('span', action, 'visually-hidden'), element('span', place),
      element('strong', time), element('small', date));
    return stop;
  }

  function day(date, heading, rows) {
    const list = element('dl', '', 'plan-rows');
    for (const [time, activity, note] of rows) {
      const entry = element('div');
      const detail = element('dd', activity);
      if (note) detail.append(element('small', note));
      entry.append(element('dt', time), detail);
      list.append(entry);
    }
    return [element('p', date, 'day-place'), element('h3', heading), list];
  }

  // Keep the original three panels usable without scripts and shared with the homepage.
  sample.querySelector('.prepare-panel .day-place').textContent = 'Friday, November 20 · Los Angeles time';
  sample.querySelector('.fly-panel .plan-rows div:first-child small').textContent = 'New York time, 2:45 PM in Los Angeles';
  sample.querySelector('.fly-panel .plan-rows div:last-child small').textContent = 'Sunday, New York time';
  const newYork = panels.map(panel => [...panel.children]);

  function render() {
    const key = picker.querySelector('input:checked').value;
    const flight = flights[key];
    const {from, to, depart, arrive, duration} = flight;
    summary.replaceChildren(
      airport('Depart ', from, depart, 'Sat, Nov 21'),
      element('span', duration, 'flight-duration'),
      airport('Arrive in ', to, arrive, 'Sun, Nov 22')
    );

    const days = key === 'new-york' ? newYork : [
      day('Friday, November 20 · ' + from + ' time', 'Before the flight.', flight.before),
      day('Saturday, November 21 · ' + from + ' time', 'Fly from ' + from + '.', flight.travel),
      day('Sunday, November 22 · ' + to + ' time', 'Land in ' + to + '.', flight.after)
    ];
    panels.forEach((panel, index) => panel.replaceChildren(...days[index]));
  }

  render();
  picker.addEventListener('change', render);
  picker.hidden = summary.hidden = false;
})();
