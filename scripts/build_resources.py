"""Produce the public resource shelf and its printable, fillable checklists.

Run with reportlab 5.2.0 installed. PDFs use standard PDF fonts. No personal
data, remote art or private files are needed. Commit the rendered PDFs too.
"""
from pathlib import Path
from html import escape

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://herolabsportsmedicine.com'
TRAVEL = ('Travel fatigue and jet lag consensus, 2021', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8279034/')
SLEEP = ('Sleep and the athlete consensus, 2021', 'https://bjsm.bmj.com/content/55/7/356')
TECH = ('AASM position on consumer sleep technology, 2018', 'https://pubmed.ncbi.nlm.nih.gov/29734997/')
# Each PDF and its screen-reader-friendly HTML counterpart use the same text.
GUIDES = [
 ('travel-checklist', 'Athlete travel checklist', 'Travel', 'Build a door-to-door timeline for an away game. Include the time between landing and getting to bed.',
  [('Before you book', [
   'Write down the date, city and local time of your first required meeting or competition.',
   'Compare that start time with your arrival date. Check for an overnight flight or a change of calendar day.',
   'Allow time for baggage, transfers, meals and hotel check-in. Confirm when your room will be available.']),
   ('Before takeoff', [
   'Save the itinerary offline. Label the time zone on each pickup, team meeting and flight.',
   'Pack essentials for a delay and confirm whom to contact if your connection changes.',
   'Mark a chance to sleep between hotel arrival and your first commitment. Flag any conflict to team staff.']),
   ('After landing', [
   'Check the local clock and confirm the next pickup with a teammate.',
   'If a delay cut into your rest, tell the person coordinating tomorrow’s schedule.',
   'Repeat this check for the return trip, including the first practice or class back home.'])],
  'A 10 pm landing and midnight hotel arrival leave seven hours before a 7 am pickup, even before you account for getting ready.', TRAVEL,
  ('Try a sample trip', '/app/#sample-trip')),
 ('wearable-guide', 'Understanding your wearable', 'Wearables', 'Use a week of readings to prepare better questions about sleep. Keep the device model and the way you wear it consistent.',
  [('Start with the recording', [
   'Check the battery, sensor fit and any gaps in the overnight record.',
   'Compare the recorded bedtime and wake time with what you remember. Flag quiet time spent awake.',
   'Note if you changed devices, updated the software or switched wrists during the week.']),
   ('Look for a pattern', [
   'Compare several nights on the same device. Mark travel, late practices and early starts.',
   'Separate estimated sleep time from time in bed. Treat sleep stages as estimates.',
   'Write down how rested you felt before opening the app. Compare that with the score.']),
   ('Decide what to ask', [
   'Find out which measurements contribute to the score and which ones the device does not report.',
   'If your experience and the score disagree, bring both observations to your next conversation with staff.',
   'Discuss persistent sleep concerns with a clinician. A consumer score cannot diagnose a sleep disorder or clear you for sport.'])],
  'A tracker can mistake quiet reading for sleep. Check when you put the book down before interpreting a long sleep estimate.', TECH,
  ('Compare sleep trackers', '/learn/wearable-sleep-tracking/')),
 ('team-checklist', 'Team physician’s recovery checklist', 'Team care', 'Coordinate the next day with athletic trainers, coaches and travel staff. Use your established clinical and emergency protocols for individual decisions.',
  [('Before the trip', [
   'Identify the clinical lead and backup contact. Confirm the venue emergency plan and local care arrangements.',
   'Map the interval between arrival at the hotel and the first team obligation. Include transport and meals.',
   'Assign one person to update all local times and send changes to staff.']),
   ('During the trip', [
   'Confirm athletes know how to raise a concern privately and whom to reach after hours.',
   'Discuss schedule changes with the athletic trainer before the next session. Keep individual details in approved clinical systems.',
   'Identify who can revise the team schedule if travel delays shorten the overnight rest window.']),
   ('Before handing over', [
   'Agree on the next check-in and who is responsible for each open question.',
   'Share schedule decisions with staff through the appropriate channel. Keep medical details confidential.',
   'Review the first day back, including classes and training. Record one scheduling change for the next trip.'])],
  'At the staff huddle, ask who can move the morning meeting if the last bus arrives two hours late. Agree on an answer before departure.', TRAVEL,
  ('Read the travel review', '/athlete-travel-2026.html')),
 ('sleep-playbook', 'Athlete sleep and recovery playbook', 'Sleep', 'Review a week of training and sleep. Use the exercise to identify one scheduling change you can discuss with your team.',
  [('Map the week', [
   'Mark fixed obligations such as classes, treatment, practice, flights and competition.',
   'Work backward from the earliest wake-up. Include time to eat, get ready and travel.',
   'Identify the evening that leaves the least time for rest. Circle the commitment that might move.']),
   ('Keep a simple sleep diary', [
   'Each morning, note when you went to bed, when you think you fell asleep and when you woke up.',
   'Record naps, late practices and travel. A watch or ring is optional.',
   'Write down how alert you felt during your first class or team session. Keep your notes private.']),
   ('Review with your team', [
   'Compare days after late sessions with days after earlier finishes. What else changed?',
   'Choose one feasible adjustment, such as moving a nonessential morning meeting. Check again the following week.',
   'If poor sleep or daytime sleepiness persists, speak with a qualified clinician.'])],
  'A late finish and an early bus may be the hardest combination in a week. Start by asking which of those times the team can change.', SLEEP,
  ('See the athlete sleep study', '/sleep-extension-2026.html')),
]

def draw_pdf(i, guide, dest):
    from reportlab.pdfgen import canvas
    from reportlab.lib.colors import HexColor as color
    from reportlab.lib.utils import simpleSplit
    slug, title, category, intro, groups, example, ref, related = guide
    c = canvas.Canvas(str(dest), pagesize=(612,792), invariant=1, pageCompression=1)
    c.setTitle(title + ' | HERO Lab')
    c.setAuthor('HERO Lab')
    dark, teal, sky, pale = '#0B303B', '#116270', '#A3E3DC', '#E9F4F1'
    def rect(x,y,w,h,fill):
        c.setFillColor(color(fill))
        c.rect(x,792-y-h,w,h,stroke=0,fill=1)
    def label(x,y,s,size=11,face='Helvetica',ink=dark):
        c.setFillColor(color(ink))
        c.setFont(face,size)
        c.drawString(x,792-y,s)
    def para(x,y,s,maxw=509,size=11.6,lh=15.1,ink=dark):
        for ln in simpleSplit(s,'Helvetica',size,maxw):
            label(x,y,ln,size,ink=ink)
            y+=lh
        return y
    def link(x,y,txt,url):
        ink=teal
        label(x,y,txt,10.3,'Helvetica-Bold',ink)
        right=x+c.stringWidth(txt,'Helvetica-Bold',10.3)
        c.setStrokeColor(color(ink))
        c.line(x,790-y,right,790-y)
        c.linkURL(url,(x,788-y,right,802-y),relative=0)
    rect(0,0,612,133,dark)
    label(38,35,'HERO LAB    /    FIELD NOTES                                         '+category.upper(),10,'Helvetica-Bold',sky)
    label(528,35,f'0{i}  /  04',10,'Helvetica-Bold',sky)
    label(37,75,title,32 if len(title)<30 else 28,'Times-Bold','#FFFFFF')
    assert para(39,97,intro,530,11.5,15,'#FFFFFF')<=131
    y=162
    for idx,(heading,items) in enumerate(groups):
        label(39,y,f'0{idx+1}',11,'Helvetica-Bold',teal)
        label(70,y,heading,16,'Helvetica-Bold')
        y+=23
        for j,item in enumerate(items):
            c.acroForm.checkbox(name=f'{slug}-{idx+1}-{j+1}',tooltip=item,x=40,y=792-y-2,size=12,
                                checked=False,buttonStyle='check',borderWidth=1,borderColor=color(teal),
                                fillColor=color('#FFFFFF'),textColor=color(teal),fieldFlags='',annotationFlags='print')
            y=para(70,y,item,496)+8
        y+=17
    assert y-26<621,(title,y)
    rect(38,623,536,73,pale)
    label(51,643,'EXAMPLE',9.5,'Helvetica-Bold',teal)
    assert para(51,662,example,500,11.5,14)<700
    link(39,722,*ref)
    link(399,722,related[0],BASE+related[1])
    label(39,750,'For education and planning. Follow your team’s clinical protocols. Keep completed copies private.',10)
    label(39,768,'HERO LAB     /     DEC 2026',9.3,'Helvetica-Bold',teal)
    link(397,768,'herolabsportsmedicine.com',BASE+'/resources/')
    c.showPage()
    c.save()

def cards():
    blocks=[]
    for i,(slug,title,category,intro,groups,example,ref,related) in enumerate(GUIDES,1):
        href=f'/resources/files/{slug}.pdf'
        steps=''.join('<h3>'+heading+'</h3><ul>'+''.join(f'<li>{escape(item)}</li>' for item in items)+'</ul>' for heading,items in groups)
        blocks.append(f'''    <article id="{slug}" tabindex="-1">
      <div class="paper" aria-hidden="true"><span>HERO LAB</span><b>0{i}</b><span>{category}</span></div>
      <div class="copy">
        <p class="tag">{category}</p>
        <h2>{escape(title)}</h2>
        <p>{escape(intro)}</p>
        <div class="actions">
          <a class="download" download href="{href}" data-analytics="resource-download" data-analytics-id="{slug}" aria-label="Download PDF for {escape(title)}">Download PDF <span aria-hidden="true">↓</span></a>
          <a href="{related[1]}">{related[0]} <span aria-hidden="true">→</span></a>
        </div>
        <details><summary>Read online<span class="sr-only">, {escape(title)}</span></summary>
          {steps}
          <p class="example"><strong>Example.</strong> {escape(example)}</p>
          <p>Source <a href="{ref[1]}">{ref[0]}</a></p>
        </details>
      </div>
    </article>''')
    return '\n'.join(blocks)

if __name__=='__main__':
    for i, guide in enumerate(GUIDES,1):
        draw_pdf(i,guide,ROOT/'resources/files'/(guide[0]+'.pdf'))
