"""Build the authored, deterministic offline challenge bank.

Each topic has eight different problem families and ten checked instances of each.
The generated JSON is committed with the app; no provider is called at runtime.
"""
from collections import Counter
from fractions import Fraction
from math import comb, factorial, gcd, isqrt
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'rag_aptitude_solver' / 'data'
BASE = json.loads((DATA / 'practice_bank.json').read_text(encoding='utf-8'))
EXTRA = json.loads((DATA / 'ready_challenge_extra.json').read_text(encoding='utf-8'))
TOPICS = sorted({(q['subject'], q['topic']) for q in BASE + EXTRA})
FAMILIES = {}

def family(name):
    def decorate(fn):
        FAMILIES[name] = fn
        return fn
    return decorate

def item(question, answer, working, options=None):
    answer = str(answer)
    if options is None:
        assert Fraction(answer).denominator == 1, (question, answer)
        return question, answer, working, 'numeric', None
    assert len(options) == 4 and len(set(options)) == 4 and answer in options
    return question, answer, working, 'mcq', options

def iv(n):
    return n % 10 + 1

@family('pct_of')
def _(n):
    p=5*iv(n);base=100*iv(n)
    return item(f'A scholarship covers {p}% of a course fee of {base} rupees. How many rupees does it cover?',base*p//100,f'{p}% of {base} = {base} × {p}/100 = {base*p//100}.')

@family('reverse_pct')
def _(n):
    p=10*iv(n);original=100*iv(n);final=original*(100+p)//100
    return item(f'After a {p}% increase, a lab budget is {final} rupees. What was the original budget?',original,f'Original × (100+{p})/100 = {final}; original = {final} × 100/{100+p} = {original}.')

@family('pct_change')
def _(n):
    old=20*iv(n);change=2*iv(n)
    return item(f'A reading rose from {old} to {old+change}. What is the percentage increase?',10,f'Increase is {change}; percentage increase = {change}/{old} × 100 = 10%.')

@family('repeated_pct')
def _(n):
    start=1000*iv(n);rise=10*iv(n);fall=5*iv(n)
    return item(f'A value starts at {start}, rises by {rise}%, then falls by {fall}%. What is its final value?',start*(100+rise)*(100-fall)//10000,f'Apply changes successively: {start} × (1+{rise}/100) × (1-{fall}/100) = {start*(100+rise)*(100-fall)//10000}.')

@family('percentage_points')
def _(n):
    a=20+iv(n);b=a+5+iv(n)
    return item(f'Attendance changed from {a}% to {b}%. By how many percentage points did it rise?',b-a,f'Subtract the percentages: {b} − {a} = {b-a} percentage points.')

@family('simple_interest')
def _(n):
    p=1000*iv(n);r=5+iv(n);t=2
    return item(f'Find the simple interest on {p} rupees at {r}% per year for {t} years.',p*r*t//100,f'SI = PRT/100 = {p} × {r} × {t}/100 = {p*r*t//100}.')

@family('principal')
def _(n):
    p=1000*iv(n);r=5+iv(n);si=p*r*2//100
    return item(f'Simple interest for 2 years at {r}% is {si} rupees. Find the principal.',p,f'P = SI × 100/(R × T) = {si} × 100/({r} × 2) = {p}.')

@family('interest_rate')
def _(n):
    p=2000*iv(n);r=4+iv(n);si=p*r*2//100
    return item(f'On {p} rupees, 2 years of simple interest is {si} rupees. Find the annual rate in percent.',r,f'R = SI × 100/(P × T) = {si} × 100/({p} × 2) = {r}%.')

@family('interest_time')
def _(n):
    p=1000*iv(n);r=10;t=1+iv(n);si=p*r*t//100
    return item(f'At {r}% simple interest, {p} rupees earns {si} rupees. Find the time in years.',t,f'T = SI × 100/(P × R) = {si} × 100/({p} × {r}) = {t}.')

@family('simple_amount')
def _(n):
    p=1000*iv(n);r=5;t=1+iv(n);a=p+p*r*t//100
    return item(f'What is the amount after {t} years on {p} rupees at {r}% simple interest?',a,f'Amount = P + PRT/100 = {p} + {p*r*t//100} = {a}.')

@family('compound_amount')
def _(n):
    p=100*iv(n);t=2;a=p*121//100
    return item(f'Find the amount on {p} rupees after 2 years at 10% compound interest per year.',a,f'A = P(1.1)^2 = {p} × 1.21 = {a}.')

@family('compound_interest')
def _(n):
    p=100*iv(n);ci=p*21//100
    return item(f'How much compound interest is earned on {p} rupees in 2 years at 10% annually?',ci,f'Amount = {p} × 1.1² = {p+ci}; interest = amount − principal = {ci}.')

@family('growth_double')
def _(n):
    p=100*iv(n);a=p*4
    return item(f'A quantity doubles every year. It begins at {p}. What is its value after 2 years?',a,f'Doubling twice multiplies by 2² = 4; {p} × 4 = {a}.')

@family('present_value')
def _(n):
    p=100*iv(n);future=p*121//100
    return item(f'A sum becomes {future} after 2 years at 10% compound interest. Find its starting value.',p,f'P = A/(1.1)² = {future}/1.21 = {p}.')

@family('compound_three')
def _(n):
    p=1000*iv(n);a=p*1331//1000
    return item(f'A deposit of {p} grows by 10% annually for 3 years. Find the final amount.',a,f'A = {p}(1.1)³ = {p} × 1.331 = {a}.')

@family('mean')
def _(n):
    a=4+iv(n);values=[a,a+2,a+4,a+6,a+8]
    return item(f'Find the arithmetic mean of {", ".join(map(str,values))}.',a+4,f'Sum = {sum(values)}; mean = {sum(values)}/5 = {a+4}.')

@family('missing_mean')
def _(n):
    a=iv(n);target=a+5;known=[a,a+2,a+4];missing=4*target-sum(known)
    return item(f'Four measurements average {target}. Three are {", ".join(map(str,known))}. Find the fourth.',missing,f'Total = 4 × {target} = {4*target}; fourth = total − {sum(known)} = {missing}.')

@family('combined_mean')
def _(n):
    a=10+iv(n);b=a+5;ans=(2*a+3*b)//5
    return item(f'Two scores have average {a}; three other scores have average {b}. Find the average of all five.',ans,f'Combined mean = (2 × {a} + 3 × {b})/5 = {ans}.')

@family('weighted_mean')
def _(n):
    a=10+iv(n);b=a+4;ans=(a+b)//2
    return item(f'A subject has two equally weighted tests scoring {a} and {b}. What is the final average?',ans,f'Equal weights give ({a}+{b})/2 = {ans}.')

@family('median')
def _(n):
    a=iv(n);values=[a+8,a,a+4,a+2,a+6]
    return item(f'Find the median of {", ".join(map(str,values))}.',a+4,f'Order the five values: {a}, {a+2}, {a+4}, {a+6}, {a+8}. The middle is {a+4}.')

@family('ratio_share')
def _(n):
    a=2+iv(n);b=a+2;total=10*(a+b)
    return item(f'Split {total} rupees in the ratio {a}:{b}. What is the smaller share?',10*a,f'Total parts = {a+b}; one part = {total}/{a+b} = 10; smaller share = {a} × 10 = {10*a}.')

@family('ratio_scale')
def _(n):
    a=2+iv(n);b=a+3;k=4+iv(n)
    return item(f'A recipe uses ingredients in the ratio {a}:{b}. If the first amount is {a*k} g, how many grams of the second are needed?',b*k,f'The scale factor is {a*k}/{a} = {k}; second amount = {b} × {k} = {b*k}.')

@family('direct_prop')
def _(n):
    n=iv(n);cost=3*n;units=5+n
    return item(f'{n} identical pens cost {cost} rupees. What do {units} pens cost?',3*units,f'Unit price = {cost}/{n} = 3; cost for {units} pens = {3*units}.')

@family('inverse_prop')
def _(n):
    workers=2*iv(n);days=12;new=workers*2
    return item(f'{workers} workers finish a job in {days} days. At the same rate, how many days do {new} workers need?',6,f'Workers × days is constant: {workers} × 12 = {new} × days; days = 6.')

@family('continued_ratio')
def _(n):
    a=2+iv(n);b=a+1;c=b+2;unit=3
    return item(f'Three funds are in the ratio {a}:{b}:{c}. The middle fund is {3*b}. Find the largest fund.',3*c,f'Middle {b} parts = {3*b}, so one part = 3; largest = {c} × 3 = {3*c}.')

@family('age_sum')
def _(n):
    child=8+iv(n);adult=child+24
    return item(f'A parent and child are 24 years apart and their ages total {child+adult}. Find the child’s age.',child,f'Child = (sum − difference)/2 = ({child+adult} − 24)/2 = {child}.')

@family('age_future')
def _(n):
    age=10+iv(n);years=2+iv(n)
    return item(f'A student is {age} years old now. How old will the student be after {years} years?',age+years,f'Future age = present age + years = {age} + {years} = {age+years}.')

@family('age_ratio')
def _(n):
    child=5+iv(n);parent=3*child
    return item(f'A parent is three times as old as a child. Together they are {parent+child} years old. Find the child’s age.',child,f'Let child = x; parent = 3x; 4x = {parent+child}; x = {child}.')

@family('age_difference')
def _(n):
    a=12+iv(n);b=a+20;years=iv(n)
    return item(f'Two people are {a} and {b} years old. What will their age difference be after {years} years?',20,'Both gain the same number of years, so the age difference stays 20.')

@family('age_parent')
def _(n):
    child=8+iv(n);parent=child+26;years=5
    return item(f'A parent is {parent} and a child is {child}. What will the parent’s age be when the child is {child+years}?',parent+years,f'The child gains {years} years, so the parent gains {years}: {parent}+{years}={parent+years}.')

@family('distance')
def _(n):
    speed=20+5*iv(n);time=2+iv(n)
    return item(f'A vehicle travels at {speed} km/h for {time} hours. Find the distance in km.',speed*time,f'Distance = speed × time = {speed} × {time} = {speed*time} km.')

@family('speed')
def _(n):
    speed=30+5*iv(n);time=2+iv(n);dist=speed*time
    return item(f'A bus covers {dist} km in {time} hours. Find its average speed in km/h.',speed,f'Speed = distance/time = {dist}/{time} = {speed} km/h.')

@family('travel_time')
def _(n):
    speed=20+5*iv(n);time=2+iv(n);dist=speed*time
    return item(f'How many hours are needed to cover {dist} km at a steady {speed} km/h?',time,f'Time = distance/speed = {dist}/{speed} = {time} hours.')

@family('relative_speed')
def _(n):
    a=20+5*iv(n);b=10+iv(n)
    return item(f'Two cyclists move toward each other at {a} and {b} km/h. What is their closing speed?',a+b,f'Opposite directions: add speeds, {a}+{b}={a+b} km/h.')

@family('train_cross')
def _(n):
    length=20*iv(n);speed=10*iv(n)
    return item(f'A train {length} m long passes a pole at {speed} m/s. How many seconds does it take?',2,f'Time = length/speed = {length}/{speed} = 2 seconds.')

# Each registered family uses a different mathematical relationship or situation.
@family('profit_percent')
def _(n):
    cost=100*iv(n);gain=5*iv(n);sale=cost*(100+gain)//100
    return item(f'An article costs {cost} rupees and sells for {sale}. Find the profit percentage.',gain,f'Profit = {sale}-{cost}={sale-cost}; profit percentage = profit/cost × 100 = {gain}%.')
@family('loss_percent')
def _(n):
    cost=100*iv(n);loss=5*iv(n);sale=cost*(100-loss)//100
    return item(f'An article bought for {cost} rupees sells for {sale}. Find the loss percentage.',loss,f'Loss = {cost}-{sale}={cost-sale}; divide by cost and multiply by 100 to get {loss}%.')
@family('selling_price')
def _(n):
    cost=100*iv(n);gain=10+iv(n);sale=cost*(100+gain)//100
    return item(f'A trader pays {cost} rupees and makes {gain}% profit. Find the selling price.',sale,f'Selling price = cost × (1+profit rate) = {cost} × (100+{gain})/100 = {sale}.')
@family('discount_price')
def _(n):
    marked=100*iv(n);discount=5*iv(n);sale=marked*(100-discount)//100
    return item(f'A product marked {marked} rupees is discounted by {discount}%. Find its sale price.',sale,f'Sale price = {marked} × (100-{discount})/100 = {sale}.')
@family('markup')
def _(n):
    cost=100*iv(n);sale=cost+10*iv(n)
    return item(f'A shop pays {cost} rupees and sells an item for {sale}. Find the rupee profit.',sale-cost,f'Profit = selling price − cost price = {sale} − {cost} = {sale-cost}.')

@family('hcf')
def _(n):
    k=iv(n)+1;a=6*k;b=15*k
    return item(f'Find the HCF of {a} and {b}.',3*k,f'HCF(6,15)=3; multiplying both by {k} gives HCF={3*k}.')
@family('lcm')
def _(n):
    k=iv(n)+1;a=4*k;b=6*k
    return item(f'Find the LCM of {a} and {b}.',12*k,f'LCM(4,6)=12; multiplying both by {k} gives LCM={12*k}.')
@family('divisibility')
def _(n):
    k=iv(n)+1;v=9*k
    return item(f'Is {v} divisible by 9? Choose the correct answer.', 'Yes',f'{v}=9×{k}, so it is divisible by 9.',['Yes','No','Only if it is even','Only if it ends in 9'])
@family('fraction_of')
def _(n):
    k=iv(n)+1;whole=12*k
    return item(f'Find three fourths of {whole}.',9*k,f'({3}/{4}) × {whole} = {9*k}.')
@family('remainder')
def _(n):
    k=iv(n)+1;v=7*k+3
    return item(f'What is the remainder when {v} is divided by 7?',3,f'{v}=7×{k}+3, so remainder is 3.')

@family('ratio_share')
def _(n):
    a=iv(n)+1;b=iv(n)+3;k=4;total=(a+b)*k
    return item(f'Share {total} tokens in ratio {a}:{b}. How many go to the first share?',a*k,f'One part = {total}/({a}+{b}) = {k}; first share={a}×{k}={a*k}.')
@family('ratio_total')
def _(n):
    a=iv(n)+1;b=a+2;k=5
    return item(f'Two quantities are in ratio {a}:{b}; the smaller is {a*k}. Find their total.',(a+b)*k,f'One part={a*k}/{a}={k}; total=({a}+{b})×{k}={(a+b)*k}.')
@family('proportion')
def _(n):
    a=iv(n)+1;b=3*a;c=iv(n)+2
    return item(f'If {a} notebooks cost {b} rupees, what do {c} notebooks cost at the same rate?',3*c,f'Unit price = {b}/{a}=3; cost for {c} is {3*c}.')
@family('direct_variation')
def _(n):
    x=iv(n)+2;y=4*x;new=x+3
    return item(f'y varies directly with x. When x={x}, y={y}. Find y when x={new}.',4*new,f'y/x={y}/{x}=4, so y=4×{new}={4*new}.')
@family('inverse_variation')
def _(n):
    workers=iv(n)+2;days=2*(workers+2)
    return item(f'{workers} workers finish a job in {days} days. How many days for {2*workers} equal workers?',days//2,f'Worker-days are constant; doubling workers halves days: {days}/2={days//2}.')

@family('work_rate')
def _(n):
    days=2*(iv(n)+2)
    return item(f'Two identical workers each need {days} days alone. How many days do they need together?',days//2,f'Combined rate is 2/{days} jobs/day; time={days}/2={days//2}.')
@family('work_units')
def _(n):
    rate=iv(n)+2;days=iv(n)+3
    return item(f'A team completes {rate} units per day. How many units in {days} days?',rate*days,f'Output = rate × days = {rate} × {days} = {rate*days}.')
@family('worker_days')
def _(n):
    workers=iv(n)+2;days=4
    return item(f'{workers} equal workers finish a task in {days} days. Find total worker-days.',workers*days,f'Worker-days = workers × days = {workers} × {days} = {workers*days}.')
@family('pipe_fill')
def _(n):
    hours=2*(iv(n)+2)
    return item(f'Two identical inlet pipes each fill a tank in {hours} hours. How long together?',hours//2,f'Combined rate is 2/{hours} tanks/hour; time={hours//2} hours.')
@family('pipe_drain')
def _(n):
    fill=iv(n)+2;drain=2*fill
    return item(f'An inlet fills a tank in {fill} hours; an outlet empties it in {drain} hours. Both run from empty. Fill time?',drain,f'Net rate=1/{fill}−1/{drain}=1/{drain}; fill time={drain} hours.')
@family('pipe_fraction')
def _(n):
    hours=4*(iv(n)+1)
    return item(f'A pipe fills a tank in {hours} hours. How many hours to fill one quarter?',hours//4,f'Time for one quarter = {hours}/4 = {hours//4} hours.')

@family('mixture_concentration')
def _(n):
    solute=iv(n)+1;water=solute*3
    return item(f'A mixture has {solute} L concentrate and {water} L water. What percent is concentrate?',25,f'Concentrate fraction={solute}/({solute}+{water})=1/4=25%.')
@family('mixture_add')
def _(n):
    acid=iv(n)+2;water=acid
    return item(f'A solution has {acid} L acid and {water} L water. How many litres of water must be added for acid to be one quarter of total?',2*acid,f'Total must be 4×{acid}; current total=2×{acid}; add {2*acid} L.')
@family('mixture_ratio')
def _(n):
    a=iv(n)+1;b=a+2
    return item(f'A blend uses {a} L of liquid A and {b} L of liquid B. Find total litres.',a+b,f'Total = {a}+{b}={a+b} L.')
@family('alligation')
def _(n):
    low=20+iv(n);high=40+iv(n);mean=30+iv(n)
    return item(f'Mix a {low}-rupee and {high}-rupee grain equally. What is the price per kg?',mean,f'Equal quantities give arithmetic mean: ({low}+{high})/2={mean}.')
@family('replacement')
def _(n):
    total=10*iv(n);removed=2*iv(n)
    return item(f'A {total}-litre tank holds pure milk. Remove {removed} litres and replace it with water. How many litres of milk remain?',total-removed,f'Milk removed={removed}; milk remaining={total}−{removed}={total-removed}.')

@family('permutation')
def _(n):
    k=iv(n)+3
    return item(f'How many ordered selections of two distinct finalists can be made from {k} people?',k*(k-1),f'First choice {k} ways, second {k-1} ways: {k}×{k-1}={k*(k-1)}.')
@family('combination')
def _(n):
    k=iv(n)+3
    return item(f'How many unordered two-person teams can be selected from {k} people?',comb(k,2),f'C({k},2)={k}×{k-1}/2={comb(k,2)}.')
@family('arrangement')
def _(n):
    k=iv(n)+2
    return item(f'How many ways can {k} different books be placed in a row?',factorial(k),f'{k}! = {factorial(k)} arrangements.')
@family('choose_three')
def _(n):
    k=iv(n)+4
    return item(f'How many three-member committees can be selected from {k} people?',comb(k,3),f'C({k},3)={k}×{k-1}×{k-2}/6={comb(k,3)}.')
@family('binary_choices')
def _(n):
    k=iv(n)+2
    return item(f'Each of {k} switches can independently be on or off. How many configurations exist?',2**k,f'Two choices for each of {k} independent switches gives 2^{k}={2**k}.')
@family('probability_bag')
def _(n):
    red=iv(n)+1;blue=red
    return item(f'A bag has {red} red and {blue} blue counters. Give the probability of red as a percentage.',50,f'Favourable/total={red}/{red+blue}=1/2=50%.')
@family('probability_complement')
def _(n):
    success=iv(n)+1;total=2*success
    return item(f'In {total} equally likely outcomes, {success} are successful. What percent are unsuccessful?',50,f'Unsuccessful outcomes={total}-{success}={success}; probability={success}/{total}=50%.')
@family('dice_outcomes')
def _(n):
    dice=2;target=2+iv(n)%11;ways=6-abs(7-target)
    return item(f'Two fair dice are rolled. How many ordered outcomes sum to {target}?',ways,f'Count (a,b) with 1≤a,b≤6 and a+b={target}: {ways} outcomes.')
@family('coin_outcomes')
def _(n):
    coins=iv(n)+1
    return item(f'{coins} fair coins are tossed. How many possible head-tail sequences?',2**coins,f'Each coin has two independent outcomes: 2^{coins}={2**coins}.')
@family('sample_space')
def _(n):
    spinner=iv(n)+2;coins=2
    return item(f'A spinner has {spinner} sectors and a coin has {coins} sides. How many ordered outcomes for one spin and toss?',spinner*coins,f'Multiply independent choices: {spinner}×{coins}={spinner*coins}.')

@family('clock_angle')
def _(n):
    hour=iv(n)%12;angle=30*hour;small=min(angle,360-angle)
    return item(f'At exactly {hour}:00, what is the smaller angle in degrees between the clock hands?',small,f'Minute hand points at 12; hour hand is {hour}×30={angle}° away; smaller angle={small}°.')
@family('minutes_elapsed')
def _(n):
    h=iv(n)+1
    return item(f'How many minutes pass from 09:00 to {9+h:02d}:00 on the same day?',60*h,f'{h} hours × 60 minutes/hour = {60*h} minutes.')
@family('day_offset')
def _(n):
    days=7*iv(n)+2
    return item(f'If today is Monday, what day is it after {days} days?','Wednesday',f'{days} mod 7 = 2; two days after Monday is Wednesday.',['Monday','Tuesday','Wednesday','Thursday'])
@family('calendar_weeks')
def _(n):
    weeks=iv(n)+1
    return item(f'How many days are there in {weeks} full weeks?',7*weeks,f'{weeks}×7={7*weeks} days.')
@family('clock_speed')
def _(n):
    h=iv(n)+1
    return item(f'How many degrees does the minute hand rotate in {h} hours?',360*h,f'One full turn is 360° per hour; {h} turns give {360*h}°.')

@family('stock_dividend')
def _(n):
    shares=iv(n)+2;dividend=iv(n)+1
    return item(f'An investor owns {shares} shares, each paying {dividend} rupees dividend. Find total dividend.',shares*dividend,f'{shares}×{dividend}={shares*dividend} rupees.')
@family('share_value')
def _(n):
    shares=iv(n)+2;price=10*iv(n)
    return item(f'{shares} shares are worth {price} rupees each. Find total market value.',shares*price,f'Shares × price = {shares}×{price}={shares*price}.')
@family('race_lead')
def _(n):
    a=10*iv(n)+20;b=a-5
    return item(f'Runner A covers {a} m while B covers {b} m in the same time. By how many metres does A lead?',5,f'Lead={a}−{b}=5 m.')
@family('race_time')
def _(n):
    distance=100*iv(n);speed=10*iv(n)
    return item(f'A runner covers {distance} m at {speed} m/s. Find time in seconds.',10,f'Time=distance/speed={distance}/{speed}=10 seconds.')
@family('stock_gain')
def _(n):
    cost=100*iv(n);sale=cost+10*iv(n)
    return item(f'A share was bought for {cost} and sold for {sale} rupees. Find gain in rupees.',sale-cost,f'Gain=selling−purchase={sale}−{cost}={sale-cost}.')

@family('bar_total')
def _(n):
    a=10*iv(n);b=20*iv(n)
    return item(f'A chart shows {a} books read on Monday and {b} on Tuesday. How many in total?',a+b,f'Sum the two chart values: {a}+{b}={a+b}.')
@family('bar_difference')
def _(n):
    a=20*iv(n);b=10*iv(n)
    return item(f'A table records {a} visitors in one week and {b} in another. Find the difference.',a-b,f'Difference={a}−{b}={a-b}.')
@family('pie_percent')
def _(n):
    sector=36*iv(n)
    return item(f'A pie chart sector spans {sector}°. What percentage of the whole is it?',sector*100//360,f'Sector percentage={sector}/360×100={sector*100//360}%.')
@family('table_average')
def _(n):
    x=iv(n)+2;values=[x,x+2,x+4]
    return item(f'Three table entries are {values[0]}, {values[1]}, and {values[2]}. Find their mean.',x+2,f'Mean=({values[0]}+{values[1]}+{values[2]})/3={x+2}.')
@family('growth_table')
def _(n):
    old=10*iv(n);new=old+5*iv(n)
    return item(f'A report lists {old} units last year and {new} this year. Find the percentage growth.',50,f'Increase={new}−{old}={5*iv(n)}; divide by old {old} and multiply by 100=50%.')

@family('linear_one_step')
def _(n):
    x=iv(n)+1;a=iv(n)+2
    return item(f'Solve {a}x = {a*x} for x.',x,f'Divide both sides by {a}: x={a*x}/{a}={x}.')
@family('linear_two_step')
def _(n):
    x=iv(n)+1;a=iv(n)+2;b=3
    return item(f'Solve {a}x + {b} = {a*x+b}.',x,f'Subtract {b}, then divide by {a}: x={a*x}/{a}={x}.')
@family('linear_brackets')
def _(n):
    x=iv(n)+1;a=iv(n)+2;b=2
    return item(f'Solve {a}(x + {b}) = {a*(x+b)}.',x,f'Divide by {a}: x+{b}={x+b}; subtract {b}: x={x}.')
@family('linear_balance')
def _(n):
    x=iv(n)+2;a=iv(n)+3;b=2;c=a*x+b-x
    return item(f'Solve {a}x + {b} = x + {c}.',x,f'Collect terms: ({a}−1)x={c}−{b}={(a-1)*x}; x={x}.')
@family('linear_word')
def _(n):
    x=iv(n)+3;a=iv(n)+2;b=4
    return item(f'A number multiplied by {a}, then increased by {b}, gives {a*x+b}. Find the number.',x,f'Let number be x; {a}x+{b}={a*x+b}; x={x}.')
@family('quadratic_roots_sum')
def _(n):
    a=iv(n)+1;b=a+2
    return item(f'For x² − {a+b}x + {a*b} = 0, find the sum of its roots.',a+b,f'By Vieta, sum of roots = −coefficient of x / coefficient of x² = {a+b}.')
@family('quadratic_roots_product')
def _(n):
    a=iv(n)+1;b=a+3
    return item(f'For x² − {a+b}x + {a*b} = 0, find the product of its roots.',a*b,f'By Vieta, product = constant / leading coefficient = {a*b}.')
@family('quadratic_discriminant')
def _(n):
    a=iv(n)+1;b=a+2;s=a+b;p=a*b
    return item(f'Find the discriminant of x² − {s}x + {p} = 0.',4,f'D=b²−4ac={s}²−4×{p}={(s*s-4*p)}=4.')
@family('quadratic_vertex')
def _(n):
    h=iv(n)+1;k=iv(n)+2
    return item(f'Find the x-coordinate of the vertex of y=(x−{h})²+{k}.',h,f'Vertex form is (x−h)²+k, so x-coordinate is h={h}.')
@family('quadratic_factor')
def _(n):
    a=iv(n)+1;b=a+1
    return item(f'One root of (x−{a})(x−{b})=0 is {a}. Find the other root.',b,f'Zero-product rule: x−{b}=0 gives x={b}.')
@family('ap_nth')
def _(n):
    first=iv(n)+1;d=2+iv(n);term=6;answer=first+5*d
    return item(f'An arithmetic progression starts at {first} with common difference {d}. Find term 6.',answer,f'a₆=a₁+(6−1)d={first}+5×{d}={answer}.')
@family('ap_sum')
def _(n):
    first=iv(n)+1;d=2;count=6;answer=count*(2*first+5*d)//2
    return item(f'An AP starts at {first}, increases by {d}, and has {count} terms. Find their sum.',answer,f'S₆=6[2×{first}+5×{d}]/2={answer}.')
@family('ap_difference')
def _(n):
    a=iv(n)+1;d=iv(n)+2
    return item(f'Consecutive terms of an AP are {a}, {a+d}, {a+2*d}. Find its common difference.',d,f'Subtract consecutive terms: {a+d}−{a}={d}.')
@family('ap_missing')
def _(n):
    a=iv(n)+1;d=iv(n)+2
    return item(f'The AP is {a}, __, {a+2*d}. Find the missing middle term.',a+d,f'Middle term is arithmetic mean of endpoints: ({a}+{a+2*d})/2={a+d}.')
@family('ap_index')
def _(n):
    a=iv(n)+1;d=3;index=iv(n)+3;value=a+(index-1)*d
    return item(f'In an AP with first term {a} and difference {d}, which term is {value}?',index,f'{value}={a}+(n−1)×{d}; n−1={(value-a)//d}; n={index}.')

@family('rect_area')
def _(n):
    length=iv(n)+3;width=iv(n)+1
    return item(f'A rectangle is {length} cm long and {width} cm wide. Find its area in cm².',length*width,f'Area=length×width={length}×{width}={length*width}.')
@family('rect_perimeter')
def _(n):
    length=iv(n)+4;width=iv(n)+2
    return item(f'A rectangle measures {length} cm by {width} cm. Find its perimeter in cm.',2*(length+width),f'Perimeter=2(l+w)=2({length}+{width})={2*(length+width)}.')
@family('triangle_area')
def _(n):
    base=2*(iv(n)+2);height=iv(n)+3
    return item(f'A triangle has base {base} cm and height {height} cm. Find its area in cm².',base*height//2,f'Area=base×height/2={base}×{height}/2={base*height//2}.')
@family('cube_volume')
def _(n):
    side=iv(n)+1
    return item(f'A cube has side {side} cm. Find its volume in cm³.',side**3,f'Volume=side³={side}³={side**3}.')
@family('circle_circumference')
def _(n):
    radius=7*(iv(n)+1)
    return item(f'Using π=22/7, find circumference of a circle of radius {radius} cm.',44*radius//7,f'C=2πr=2×22/7×{radius}={44*radius//7}.')
@family('triangle_angles')
def _(n):
    a=40+iv(n);b=50+iv(n);c=180-a-b
    return item(f'Two angles of a triangle are {a}° and {b}°. Find the third angle in degrees.',c,f'Angles total 180°; third=180−{a}−{b}={c}°.')
@family('supplementary_angle')
def _(n):
    a=60+iv(n)
    return item(f'An angle is {a}°. Find its supplementary angle in degrees.',180-a,f'Supplementary angles total 180°: 180−{a}={180-a}°.')
@family('polygon_diagonals')
def _(n):
    sides=iv(n)+3;answer=sides*(sides-3)//2
    return item(f'How many diagonals does a {sides}-sided polygon have?',answer,f'n(n−3)/2={sides}({sides}−3)/2={answer}.')
@family('coordinate_distance')
def _(n):
    x=iv(n)+1
    return item(f'Find the distance between ({x},0) and ({x+3},4).',5,f'Distance=√(3²+4²)=5.')
@family('coordinate_midpoint')
def _(n):
    x=iv(n)+1;y=iv(n)+2
    return item(f'Find the x-coordinate of the midpoint of ({x},{y}) and ({x+4},{y+2}).',x+2,f'Midpoint x=({x}+{x+4})/2={x+2}.')
@family('coordinate_slope')
def _(n):
    x=iv(n)+1;m=iv(n)+2
    return item(f'Find the slope through ({x},2) and ({x+2},{2+2*m}).',m,f'Slope=Δy/Δx=({2+2*m}−2)/2={m}.')
@family('coordinate_intercept')
def _(n):
    m=iv(n)+1;b=iv(n)+3
    return item(f'For line y={m}x+{b}, find the y-intercept.',b,f'Set x=0: y={b}.')
@family('coordinate_quadrant')
def _(n):
    x=iv(n)+1;y=iv(n)+2
    return item(f'Which quadrant contains point (−{x},{y})?','II','Negative x and positive y means Quadrant II.',['I','II','III','IV'])

@family('derivative_power')
def _(n):
    power=iv(n)+1;coefficient=iv(n)+2
    return item(f'For f(x)={coefficient}x^{power}, find f′(1).',coefficient*power,f'Power rule: f′(x)={coefficient*power}x^{power-1}; at x=1, value={coefficient*power}.')
@family('derivative_linear')
def _(n):
    slope=iv(n)+2;constant=iv(n)+4
    return item(f'Find the slope of y={slope}x+{constant}.',slope,f'Derivative of ax+b is a, so slope={slope}.')
@family('derivative_quadratic')
def _(n):
    a=iv(n)+1;x=2
    return item(f'Find the derivative of {a}x² at x={x}.',2*a*x,f'd({a}x²)/dx={2*a}x; at x={x}, value={2*a*x}.')
@family('limit_polynomial')
def _(n):
    a=iv(n)+1;b=iv(n)+2;x=2
    return item(f'Find lim(x→2) of {a}x+{b}.',2*a+b,f'Polynomials are continuous; substitute x=2: {a}×2+{b}={2*a+b}.')
@family('chain_rule')
def _(n):
    a=iv(n)+1;b=2
    return item(f'For f(x)=({a}x+{b})², find f′(0).',2*a*b,f'Chain rule: f′(x)=2({a}x+{b})×{a}; at 0, value={2*a*b}.')
@family('integral_power')
def _(n):
    a=iv(n)+1;power=2
    return item(f'Evaluate ∫₀¹ {3*a}x² dx.',a,f'Antiderivative is {a}x³; evaluate from 0 to 1 gives {a}.')
@family('integral_linear')
def _(n):
    a=iv(n)+1
    return item(f'Evaluate ∫₀² {a}x dx.',2*a,f'Antiderivative is {a}x²/2; from 0 to 2 gives {2*a}.')
@family('integral_constant')
def _(n):
    a=iv(n)+2;length=iv(n)+1
    return item(f'Evaluate ∫₀^{length} {a} dx.',a*length,f'Integral of constant={a}×interval length {length}={a*length}.')
@family('area_under_curve')
def _(n):
    a=iv(n)+1
    return item(f'Find area under y={a}x between x=0 and x=2.',2*a,f'Area=∫₀² {a}x dx={a}[x²/2]₀²={2*a}.')
@family('integral_exponential')
def _(n):
    a=iv(n)+1
    return item(f'Find ∫₀¹ {a}e^x dx in terms of e. Which expression is correct?',f'{a}(e−1)',f'Antiderivative of {a}e^x is {a}e^x; endpoint difference={a}(e−1).',[f'{a}(e−1)',f'{a}e',f'e−{a}',f'{a}(e+1)'])
@family('ode_exponential')
def _(n):
    k=iv(n)+1
    return item(f'For differential equation y′={k}y with y(0)=1, find y′(0).',k,f'At x=0, y=1; y′(0)={k}×1={k}.')
@family('ode_constant')
def _(n):
    k=iv(n)+1
    return item(f'Solve y′={k} with y(0)=2. Find y(3).',3*k+2,f'Integrate to y={k}x+C; C=2; y(3)={3*k+2}.')
@family('ode_second')
def _(n):
    a=iv(n)+1
    return item(f'For y={a}x²+3x+2, find y″.',2*a,f'y′={2*a}x+3; differentiating again gives {2*a}.')
@family('vector_dot')
def _(n):
    a=iv(n)+1;b=iv(n)+2
    return item(f'Find dot product ({a},1)·(2,{b}).',2*a+b,f'Dot product={a}×2+1×{b}={2*a+b}.')
@family('vector_norm')
def _(n):
    k=iv(n)+1
    return item(f'Find magnitude of vector ({3*k},{4*k}).',5*k,f'√(({3*k})²+({4*k})²)=5×{k}={5*k}.')
@family('vector_sum')
def _(n):
    a=iv(n)+1;b=iv(n)+2
    return item(f'Find the first component of ({a},2)+({b},3).',a+b,f'Add corresponding components: {a}+{b}={a+b}.')
@family('vector_cross')
def _(n):
    a=iv(n)+1;b=iv(n)+2
    return item(f'Find the z-component of ({a},0,0)×(0,{b},0).',a*b,f'Cross-product z component = {a}×{b}−0={a*b}.')
@family('gradient')
def _(n):
    a=iv(n)+1;b=iv(n)+2
    return item(f'For f(x,y)={a}x²+{b}y, find ∂f/∂x at (2,1).',4*a,f'Partial derivative in x is {2*a}x; at x=2 it is {4*a}.')
@family('divergence')
def _(n):
    a=iv(n)+1;b=iv(n)+2
    return item(f'For F(x,y)=({a}x,{b}y), find divergence ∇·F.',a+b,f'∂({a}x)/∂x + ∂({b}y)/∂y = {a}+{b}={a+b}.')

@family('determinant_two')
def _(n):
    a=iv(n)+2;b=iv(n)+1
    return item(f'Find determinant of [[{a},1],[1,{b}]].',a*b-1,f'For 2×2 matrix, ad−bc={a}×{b}−1={a*b-1}.')
@family('matrix_trace')
def _(n):
    a=iv(n)+1;b=iv(n)+3
    return item(f'Find trace of [[{a},2],[3,{b}]].',a+b,f'Trace is sum of diagonal entries: {a}+{b}={a+b}.')
@family('matrix_multiply')
def _(n):
    a=iv(n)+1;b=iv(n)+2
    return item(f'Find top-left entry of [[{a},1],[0,2]] × [[2,0],[{b},1]].',2*a+b,f'Row 1 · column 1 = {a}×2+1×{b}={2*a+b}.')
@family('matrix_inverse_det')
def _(n):
    a=iv(n)+2
    return item(f'A diagonal matrix has entries {a} and 1. Find determinant of its inverse.',f'1/{a}',f'Det(A)={a}; det(A⁻¹)=1/det(A)=1/{a}.',[f'1/{a}',str(a),str(a+1),'1'])
@family('eigen_diagonal')
def _(n):
    a=iv(n)+2;b=a+3
    return item(f'For diagonal matrix diag({a},{b}), find its larger eigenvalue.',b,f'Eigenvalues of a diagonal matrix are its diagonal entries; larger is {b}.')
@family('eigen_sum')
def _(n):
    a=iv(n)+1;b=a+2
    return item(f'A 2×2 matrix has eigenvalues {a} and {b}. Find their sum.',a+b,f'Sum={a}+{b}={a+b}, equal to matrix trace.')

@family('laplace_constant')
def _(n):
    a=2*iv(n);s=2;answer=a//2
    return item(f'For f(t)={a}, evaluate its Laplace transform F(s) at s={s}.',answer,f'Laplace of constant {a} is {a}/s; at s=2 it is {a}/2={answer}.')
@family('laplace_t')
def _(n):
    a=iv(n)+1
    return item(f'For f(t)={a}t, evaluate Laplace transform at s=1.',a,f'L{{t}}=1/s²; at s=1, {a}/1²={a}.')
@family('laplace_exp')
def _(n):
    a=iv(n)+1
    return item(f'For f(t)=e^({a}t), which Laplace transform expression is correct?',f'1/(s−{a})',f'L{{e^(at)}}=1/(s−a), so a={a} gives 1/(s−{a}).',[f'1/(s−{a})',f'1/(s+{a})',f's−{a}',f'{a}/s'])
@family('fourier_dc')
def _(n):
    a=iv(n)+1
    return item(f'A periodic signal is constant at {a}. What is its average (DC) value?',a,f'The mean of a constant signal is itself: {a}.')
@family('fourier_period')
def _(n):
    f=iv(n)+1
    return item(f'A signal repeats every {f} seconds. How many cycles occur in {2*f} seconds?',2,f'Cycles=elapsed time/period={2*f}/{f}=2.')

@family('mean')
def _(n):
    x=iv(n)+1
    return item(f'Find mean of {x}, {x+2}, and {x+4}.',x+2,f'Mean=({x}+{x+2}+{x+4})/3={x+2}.')
@family('missing_mean')
def _(n):
    x=iv(n)+1
    return item(f'Three numbers have mean {x+2}; two are {x} and {x+2}. Find the third.',x+4,f'Total=3×{x+2}; third=total−{x}−{x+2}={x+4}.')
@family('combined_mean')
def _(n):
    a=iv(n)+1;b=a+5
    return item(f'Two scores have mean {a} and three scores have mean {b}. Find combined mean.',a+3,f'Combined mean=(2×{a}+3×{b})/5={a+3}.')
@family('weighted_mean')
def _(n):
    a=iv(n)+1;b=a+4
    return item(f'A value {a} has weight 3 and value {b} has weight 1. Find weighted mean.',a+1,f'Weighted mean=(3×{a}+{b})/4={a+1}.')
@family('median')
def _(n):
    x=iv(n)+1
    return item(f'Find median of {x+5}, {x}, and {x+2}.',x+2,f'Sort to {x}, {x+2}, {x+5}; middle is {x+2}.')
@family('variance')
def _(n):
    x=iv(n)+1
    return item(f'Find population variance of the two observations {x} and {x+4}.',4,f'Mean={x+2}; squared deviations are 4 and 4, so variance=(4+4)/2=4.')
@family('standard_deviation')
def _(n):
    x=iv(n)+1
    return item(f'Find population standard deviation of {x} and {x+6}.',3,f'Mean={x+3}; variance=(9+9)/2=9; standard deviation=√9=3.')
@family('markov_step')
def _(n):
    a=iv(n)+1
    return item(f'A Markov state has {a} occupants and every occupant stays in the same state with probability 1. Expected occupants after one step?',a,'Transition probability 1 preserves every occupant, so the count remains '+str(a)+'.')
@family('binomial_mean')
def _(n):
    trials=2*(iv(n)+1)
    return item(f'For Binomial(n={trials}, p=1/2), find expected successes.',trials//2,f'E[X]=np={trials}×1/2={trials//2}.')
@family('poisson_mean')
def _(n):
    lam=iv(n)+1
    return item(f'A Poisson random variable has rate λ={lam}. What is its variance?',lam,f'Poisson variance equals λ={lam}.')
@family('complex_modulus')
def _(n):
    k=iv(n)+1
    return item(f'Find modulus of complex number {3*k}+{4*k}i.',5*k,f'|z|=√(({3*k})²+({4*k})²)={5*k}.')
@family('complex_conjugate')
def _(n):
    a=iv(n)+1;b=iv(n)+2
    return item(f'What is imaginary coefficient of conjugate of {a}+{b}i?',-b,f'Conjugation changes sign of imaginary term: {a}−{b}i, coefficient=−{b}.')
@family('newton_step')
def _(n):
    a=iv(n)+2
    return item(f'Use one Newton step on f(x)=x−{a} from x₀=0. Find x₁.',a,f'x₁=x₀−f(x₀)/f′(x₀)=0−(−{a})/1={a}.')
@family('trapezoid_rule')
def _(n):
    a=iv(n)+1
    return item(f'Approximate ∫₀² {a}x dx using one trapezoid.',2*a,f'Trapezoid area=(2/2)[f(0)+f(2)]=0+{2*a}={2*a}.')
@family('optimization_vertex')
def _(n):
    h=iv(n)+1;k=iv(n)+2
    return item(f'Find minimum value of f(x)=(x−{h})²+{k}.',k,f'Square is ≥0, attaining 0 at x={h}; minimum={k}.')
@family('logarithm')
def _(n):
    power=iv(n)+1
    return item(f'Find log₂({2**power}).',power,f'2^{power}={2**power}, so log₂({2**power})={power}.')
@family('square_root')
def _(n):
    root=iv(n)+2
    return item(f'Find positive square root of {root**2}.',root,f'{root}²={root**2}; principal square root={root}.')
@family('set_union')
def _(n):
    a=iv(n)+2;b=iv(n)+3;overlap=2
    return item(f'Finite sets A and B have {a} and {b} elements, with {overlap} shared. Find |A∪B|.',a+b-overlap,f'Inclusion-exclusion: |A∪B|={a}+{b}−{overlap}={a+b-overlap}.')
@family('set_complement')
def _(n):
    total=20+iv(n);inside=iv(n)+2
    return item(f'Universal set has {total} elements and subset A has {inside}. Find |Aᶜ|.',total-inside,f'Complement count={total}−{inside}={total-inside}.')
@family('function_evaluation')
def _(n):
    a=iv(n)+2;b=iv(n)+1;x=2
    return item(f'For f(x)={a}x+{b}, find f(2).',2*a+b,f'Substitute x=2: {a}×2+{b}={2*a+b}.')
@family('discrete_edges')
def _(n):
    vertices=iv(n)+3
    return item(f'A complete undirected graph has {vertices} vertices. How many edges?',comb(vertices,2),f'Each pair of vertices forms one edge: C({vertices},2)={comb(vertices,2)}.')
@family('discrete_degree')
def _(n):
    vertices=iv(n)+3
    return item(f'In a complete graph with {vertices} vertices, what is each vertex degree?',vertices-1,f'Each vertex joins the other {vertices-1} vertices.')
@family('or_path')
def _(n):
    a=iv(n)+2;b=iv(n)+4
    return item(f'A network has two parallel routes of lengths {a} and {b}. Find shortest route length.',a,f'Choose the smaller path length, min({a},{b})={a}.')
@family('or_capacity')
def _(n):
    a=iv(n)+2;b=iv(n)+4
    return item(f'Two sequential operations can process {a} and {b} units/hour. Find bottleneck throughput.',a,f'Series throughput is limited by slower operation: min({a},{b})={a}.')

@family('trig_sine')
def _(n):
    k=iv(n)+1
    return item(f'A right triangle has opposite side {3*k} and hypotenuse {5*k}. Find sin θ as a percentage.',60,f'sin θ=opposite/hypotenuse={3*k}/{5*k}=3/5=60%.')
@family('trig_cosine')
def _(n):
    k=iv(n)+1
    return item(f'A right triangle has adjacent side {4*k} and hypotenuse {5*k}. Find cos θ as a percentage.',80,f'cos θ=adjacent/hypotenuse={4*k}/{5*k}=4/5=80%.')
@family('trig_tangent')
def _(n):
    k=iv(n)+1
    return item(f'A right triangle has opposite side {3*k} and adjacent side {4*k}. Which is tan θ?', '3/4',f'tan θ=opposite/adjacent={3*k}/{4*k}=3/4.',['3/4','4/3','3/5','4/5'])
@family('trig_tower_45')
def _(n):
    distance=iv(n)+2
    return item(f'A pole is viewed at 45° from {distance} m away on level ground. Find pole height in metres.',distance,f'tan45°=height/{distance}=1; height={distance} m.')
@family('trig_pythagoras')
def _(n):
    k=iv(n)+1
    return item(f'A right triangle has legs {3*k} and {4*k}. Find hypotenuse.',5*k,f'Pythagoras: √(({3*k})²+({4*k})²)={5*k}.')

@family('number_series_linear')
def _(n):
    a=iv(n)+1;d=iv(n)+2
    return item(f'Find next term: {a}, {a+d}, {a+2*d}, {a+3*d}, __.',a+4*d,f'Add common difference {d}; next={a+4*d}.')
@family('number_series_square')
def _(n):
    k=iv(n)+1
    return item(f'Find next square in sequence: {k*k}, {(k+1)**2}, {(k+2)**2}, __.',(k+3)**2,f'Consecutive squares; next=({k}+3)²={(k+3)**2}.')
@family('number_series_double')
def _(n):
    k=iv(n)+1
    return item(f'Find next term: {k}, {2*k}, {4*k}, {8*k}, __.',16*k,f'Each term doubles: next={8*k}×2={16*k}.')
@family('number_series_alternate')
def _(n):
    k=iv(n)+1
    return item(f'Find next term: {k}, {k+2}, {k+1}, {k+3}, {k+2}, __.',k+4,f'Odd positions are {k},{k+1},{k+2}; even positions are {k+2},{k+3},{k+4}.')
@family('number_series_cube')
def _(n):
    k=iv(n)+1
    return item(f'Find next cube: {k**3}, {(k+1)**3}, {(k+2)**3}, __.',(k+3)**3,f'Consecutive cubes; next=({k}+3)³={(k+3)**3}.')
@family('alphabet_next')
def _(n):
    i=iv(n);a=chr(65+i);b=chr(66+i)
    return item(f'What letter immediately follows {a} in the English alphabet?',b,f'After {a} comes {b}.',[b,a,chr(67+i),chr(64+i)])
@family('alphabet_skip')
def _(n):
    i=iv(n);letters=[chr(65+i+2*j) for j in range(4)]
    return item(f'Complete the letter series {letters[0]}, {letters[1]}, {letters[2]}, __.',letters[3],'Each step advances two alphabet positions.',[letters[3],letters[2],chr(66+i+4),chr(65+i+7)])
@family('alphabet_position')
def _(n):
    position=iv(n)+3;letter=chr(64+position)
    return item(f'What is the alphabet position of letter {letter}?',position,f'A=1, so {letter} is letter {position}.')
@family('alphabet_reverse')
def _(n):
    position=iv(n)+2;letter=chr(64+position)
    return item(f'Which English letter is at position {position}?',letter,f'Counting A as 1 gives position {position} = {letter}.',[letter,chr(63+position),chr(65+position),chr(66+position)])
@family('alphabet_shift')
def _(n):
    i=iv(n)+2;letter=chr(65+i);shifted=chr(67+i)
    return item(f'In a code every letter moves two places forward. What does {letter} become?',shifted,f'Move {letter} forward twice to {shifted}.',[shifted,letter,chr(66+i),chr(68+i)])

@family('cube_count')
def _(n):
    k=iv(n)+2
    return item(f'A large cube is cut into {k} parts along each edge. How many small cubes are made?',k**3,f'Number of cubes={k}³={k**3}.')
@family('cube_unpainted')
def _(n):
    k=iv(n)+2
    return item(f'Paint a cube then divide each edge into {k} pieces. How many small cubes have no painted face?',(k-2)**3,f'Interior cube has ({k}−2) pieces per edge: {(k-2)**3}.')
@family('cube_one_face')
def _(n):
    k=iv(n)+2
    return item(f'Paint all faces of a cube, then cut each edge into {k} pieces. How many small cubes have exactly one painted face?',6*(k-2)**2,f'Each face interior contributes ({k}−2)², times six = {6*(k-2)**2}.')
@family('sufficiency_even')
def _(n):
    k=iv(n)+2;v=2*k
    return item(f'Statement: integer x={v}. Is that statement alone sufficient to decide whether x is even?', 'Yes',f'x={v}=2×{k}, so parity is determined.',['Yes','No','Only with a second statement','Only if x is prime'])
@family('sufficiency_sign')
def _(n):
    k=iv(n)+2
    return item(f'Statement: x²={k*k}. Is it sufficient to determine the sign of real x?', 'No',f'Both x={k} and x=−{k} satisfy the statement.',['Yes','No','Only when x=0','Only when x is an integer'])

@family('logic_implication')
def _(n):
    k=iv(n)+2
    return item(f'Every multiple of {2*k} is even. Is {2*k*3} necessarily even?', 'Yes',f'{2*k*3}=2×{k*3}, so it is even.',['Yes','No','Only if prime','Cannot be determined'])
@family('logic_counterexample')
def _(n):
    k=iv(n)+2
    return item(f'Claim: every number greater than {k} is even. Which number is a counterexample?',str(2*k+1),f'{2*k+1} is odd and greater than {k}.',[str(2*k+1),str(2*k),str(2*k+2),str(2*k+4)])
@family('logic_conjunction')
def _(n):
    k=iv(n)+2;v=2*k
    return item(f'For x={v}, is “x is even AND x is positive” true?', 'True',f'{v} is divisible by 2 and exceeds 0; both parts are true.',['True','False','Only the first part','Only the second part'])
@family('logic_disjunction')
def _(n):
    k=iv(n)+2;v=2*k+1
    return item(f'For x={v}, is “x is even OR x is positive” true?', 'True',f'{v} is positive, so the OR statement is true.',['True','False','Only if x is even','Cannot be determined'])
@family('logic_transitive')
def _(n):
    a=iv(n)+2;b=a+2;c=b+3
    return item(f'A is shorter than B ({a}<{b}); B is shorter than C ({b}<{c}). Who is tallest?', 'C','By transitivity, A<B<C, so C is tallest.',['A','B','C','They are equal'])

SYNONYMS=[('brief','short','distant','costly','unclear'),('rapid','swift','silent','narrow','late'),('accurate','correct','fragile','ancient','rough'),('essential','necessary','optional','distant','tiny'),('calm','peaceful','noisy','heavy','uncertain'),('expand','enlarge','reduce','erase','delay'),('observe','notice','forget','invent','remove'),('assist','help','hinder','ignore','question'),('reliable','dependable','temporary','vague','rare'),('complex','complicated','simple','empty','slow')]
ANTONYMS=[('scarce','abundant','rare','limited','few'),('ancient','modern','old','historic','early'),('accept','reject','receive','allow','welcome'),('increase','decrease','grow','expand','raise'),('transparent','opaque','clear','visible','open'),('temporary','permanent','brief','short','passing'),('accurate','incorrect','precise','exact','right'),('include','exclude','contain','embrace','admit'),('optimistic','pessimistic','hopeful','positive','confident'),('major','minor','large','main','important')]
AGREEMENT=[('The list of names ___ complete.','is','are','were','have'),('Each student ___ a notebook.','has','have','are','were'),('The students ___ ready.','are','is','was','has'),('Neither of the answers ___ correct.','is','are','have','were'),('The books on the shelf ___ to Mira.','belong','belongs','is','was'),('One of the teachers ___ the answer.','knows','know','are','have'),('The results ___ an improvement.','show','shows','is','has'),('A pair of shoes ___ missing.','is','are','were','have'),('My friends ___ every weekend.','visit','visits','is','has'),('The quality of the answers ___ to us.','matters','matter','are','have')]
PREPOSITIONS=[('She is interested ___ mathematics.','in','on','at','for'),('The meeting begins ___ noon.','at','in','on','by'),('He arrived ___ Monday.','on','in','at','to'),('They walked ___ the bridge.','across','among','inside','during'),('This book belongs ___ Riya.','to','at','from','by'),('She depends ___ her notes.','on','at','for','with'),('The child is afraid ___ heights.','of','by','at','on'),('We are responsible ___ the result.','for','to','in','at'),('The key is ___ the table.','under','during','since','between'),('They agreed ___ the proposal.','to','at','in','on')]
INFERENCES=[('All squares are rectangles. A figure is a square.','It is a rectangle','It is a circle','It has five sides','Its area is zero'),('Every bird in this aviary is tagged. A parrot is in this aviary.','The parrot is tagged','The parrot is wild','All birds are parrots','Tags prevent flight'),('The library closes at 6 pm. Mira arrived at 7 pm.','Mira arrived after closing','Mira arrived before opening','The library closed at 7 pm','Mira worked there'),('All members paid the fee. Dev is a member.','Dev paid the fee','Dev is the treasurer','No one paid','Dev is not a member'),('The train leaves at 8 am. Arun arrived at 8:30 am.','Arun arrived after departure','The train left late','Arun boarded at 8 am','The train was cancelled'),('Every exam ticket has a serial number. This is an exam ticket.','It has a serial number','It has a photograph','It is invalid','It is a paper ticket'),('The cafe serves lunch only after noon. It is 11 am.','Lunch service has not started','Lunch service ended','The cafe is closed','Breakfast is unavailable'),('All red cards are numbered. This card is red.','This card is numbered','This card is blue','Every numbered card is red','This card has number one'),('The bus stops at each station. Elm is a station on its route.','The bus stops at Elm','Elm is the last stop','The bus skips Elm','Elm is a train station'),('Every submitted form needs a signature. This form was submitted.','It needs a signature','It is approved','It has no date','It was submitted online')]

@family('verbal_synonym')
def _(n):
    word,answer,*wrong=SYNONYMS[n%10]
    return item(f'Choose the closest meaning of “{word}”.',answer,f'“{word}” means “{answer}” in this context.',[answer,*wrong])
@family('verbal_antonym')
def _(n):
    word,answer,*wrong=ANTONYMS[n%10]
    return item(f'Choose the opposite of “{word}”.',answer,f'“{answer}” contrasts with “{word}”.',[answer,*wrong])
@family('verbal_agreement')
def _(n):
    phrase,answer,*wrong=AGREEMENT[n%10]
    return item(f'Complete with the grammatically correct verb: “{phrase}”',answer,f'The subject in “{phrase.replace("___", answer)}” takes “{answer}” in this construction.',[answer,*wrong])
@family('verbal_preposition')
def _(n):
    sentence,answer,*wrong=PREPOSITIONS[n%10]
    return item(f'Choose the correct preposition: {sentence}',answer,f'The idiomatic form is “{sentence.replace("___",answer)}”.',[answer,*wrong])
@family('verbal_inference')
def _(n):
    premise,answer,*wrong=INFERENCES[n%10]
    return item(f'Read the statements: {premise} Which conclusion necessarily follows?',answer,f'The statements directly imply: {answer}.',[answer,*wrong])

@family('age_equation')
def _(n):
    child=7+iv(n);parent=child+28;after=iv(n)+2
    return item(f'In {after} years a parent aged {parent} today will be how many years older than a child aged {child} today?',28,f'Both ages increase by {after}; their difference remains {parent}-{child}=28.')
@family('percentage_reverse_discount')
def _(n):
    original=200*iv(n);discount=25;paid=original*3//4
    return item(f'After a 25% discount, a book costs {paid} rupees. Find its marked price.',original,f'Paid price is 75% of marked price; {paid}/0.75={original}.')
@family('ap_two_terms')
def _(n):
    first=iv(n)+2;difference=iv(n)+1;third=first+2*difference;seventh=first+6*difference
    return item(f'An AP has third term {third} and seventh term {seventh}. Find its common difference.',difference,f'Four steps separate terms 3 and 7, so d=({seventh}-{third})/4={difference}.')
@family('circle_area')
def _(n):
    radius=7*iv(n);area=22*radius*radius//7
    return item(f'Find the area of a circle with radius {radius} cm using π=22/7.',area,f'Area=πr²=(22/7)×{radius}²={area} cm².')
@family('quadratic_evaluate')
def _(n):
    a=iv(n)+1;b=iv(n)+2;x=3;value=a*x*x+b*x+1
    return item(f'For f(x)={a}x²+{b}x+1, find f(3).',value,f'f(3)={a}×9+{b}×3+1={value}.')
@family('limit_difference_quotient')
def _(n):
    a=iv(n)+2
    return item(f'Evaluate lim(h→0) [({a}+h)²−{a}²]/h.',2*a,f'Expand numerator to 2×{a}h+h²; divide by h and let h→0 to get {2*a}.')
@family('laplace_t_squared')
def _(n):
    a=iv(n)+1
    return item(f'Find Laplace transform of {a}t² at s=1.',2*a,f'L{{t²}}=2/s³; at s=1, {a}×2={2*a}.')
@family('conditional_probability')
def _(n):
    k=iv(n)+2
    return item(f'A bag has {k} red and {k} blue beads. Given that the bead drawn is not blue, what is the probability it is red as a percent?',100,'Only red beads remain under the condition; conditional probability is 1=100%.')
@family('clock_overlap')
def _(n):
    h=iv(n)+1
    return item(f'The minute hand turns through how many degrees during {h} quarter-hours?',90*h,f'Each quarter-hour is 90°; {h}×90={90*h}°.')
@family('mixture_weighted_price')
def _(n):
    low=20+2*iv(n);high=low+12
    return item(f'Mix 1 kg of grain at {low} rupees/kg with 2 kg at {high} rupees/kg. Find price per kg of the blend.',low+8,f'Weighted price=({low}+2×{high})/3={low+8}.')
@family('alphabet_triplets')
def _(n):
    start=iv(n);a=chr(65+start);b=chr(65+start+3);c=chr(65+start+6);d=chr(65+start+9)
    return item(f'Continue the letter series {a}, {b}, {c}, __.',d,f'Advance three letters each step: {c}→{d}.',[d,c,chr(65+start+8),chr(65+start+10)])
@family('triangular_series')
def _(n):
    k=iv(n)+2;terms=[j*(j+1)//2 for j in range(k,k+4)]
    return item(f'Continue the triangular-number series {terms[0]}, {terms[1]}, {terms[2]}, __.',terms[3],f'Triangular number T_m=m(m+1)/2; next T_{k+3}={terms[3]}.')
@family('logic_inverse')
def _(n):
    k=iv(n)+2
    return item(f'If a number is divisible by {2*k}, it is even. Is the converse “every even number is divisible by {2*k}” always true?', 'No',f'2 is even but is not divisible by {2*k}.',['Yes','No','Only for prime numbers','Only for negative numbers'])
@family('verbal_punctuation')
def _(n):
    names=['Mira','Ravi','Sara','Arun','Nina','Dev','Leela','Kabir','Anu','Tara'];name=names[n%10]
    correct=f'{name}, please read the question.'
    return item(f'Choose the correctly punctuated direct address to {name}.',correct,'A name used in direct address is followed by a comma.',[correct,f'{name} please read the question.',f'{name} please, read the question.',f'{name}; please read the question.'])
@family('set_intersection')
def _(n):
    both=iv(n)+1;only_a=iv(n)+2;only_b=iv(n)+3
    return item(f'A Venn diagram has {only_a} in A only, {only_b} in B only, and {both} in both. Find |A∩B|.',both,f'The intersection is the shared region, which contains {both} elements.')
@family('gcd_lcm_product')
def _(n):
    a=6*iv(n);b=15*iv(n);h=3*iv(n)
    return item(f'Two positive integers are {a} and {b}, with HCF {h}. Find their LCM.',a*b//h,f'HCF×LCM=product; LCM={a}×{b}/{h}={a*b//h}.')
@family('simple_interest_difference')
def _(n):
    principal=1000*iv(n);rate=5+iv(n)
    return item(f'At {rate}% simple interest, how much extra interest does {principal} rupees earn by staying invested 3 years instead of 2?',principal*rate//100,f'The extra year earns P×R/100={principal}×{rate}/100={principal*rate//100}.')
@family('coordinate_triangle_area')
def _(n):
    base=2*(iv(n)+2);height=iv(n)+3
    return item(f'Find area of triangle with coordinates (0,0), ({base},0), and (0,{height}).',base*height//2,f'Axis-aligned base={base} and height={height}; area={base}×{height}/2={base*height//2}.')

@family('alphabet_pairs')
def _(n):
    k=iv(n)-1; pairs=[''.join(chr(65+k+2*j+t) for t in (0,1)) for j in range(4)]
    return item(f'Continue the letter-pair series {pairs[0]}, {pairs[1]}, {pairs[2]}, __.',pairs[3],f'Each pair advances two positions; the next pair is {pairs[3]}.',[pairs[3],pairs[2],pairs[1],pairs[0]])
@family('alphabet_word_shift')
def _(n):
    k=iv(n); shifted=''.join(chr(65+(ord(c)-65+k)%26) for c in 'CAT')
    choices=[shifted]+[''.join(chr(65+(ord(c)-65+k+d)%26) for c in 'CAT') for d in (1,2,3)]
    return item(f'In a letter code, each letter of CAT is shifted forward by {k} alphabet places, wrapping after Z. What is the code?',shifted,f'Shift C, A and T forward {k} places, wrapping after Z, to get {shifted}.',choices)
@family('fibonacci_series')
def _(n):
    a=iv(n);b=a+2;seq=[a,b,a+b,a+2*b,2*a+3*b]
    return item(f'Find the next term in {seq[0]}, {seq[1]}, {seq[2]}, {seq[3]}, __.',seq[4],f'Each term is the sum of the preceding two: {seq[2]}+{seq[3]}={seq[4]}.')
@family('prime_series')
def _(n):
    primes=[2,3,5,7,11,13,17,19,23,29,31,37,41,43,47,53,59,61]
    k=iv(n)-1;seq=primes[k:k+4]
    return item(f'Continue the consecutive prime series {seq[0]}, {seq[1]}, {seq[2]}, __.',seq[3],f'The next prime after {seq[2]} is {seq[3]}.')
@family('ap_average')
def _(n):
    a=iv(n)+2;d=iv(n)+1;last=a+4*d;avg=a+2*d
    return item(f'Five terms of an arithmetic progression start at {a} with common difference {d}. Find their average.',avg,f'For five equally spaced terms, the middle term is the average: {a}+2×{d}={avg}.')
@family('ap_term_count')
def _(n):
    a=iv(n)+1;d=iv(n)+2;count=iv(n)+5;last=a+(count-1)*d
    return item(f'An arithmetic progression begins at {a}, increases by {d}, and ends at {last}. How many terms are there?',count,f'n=({last}−{a})/{d}+1={count}.')
@family('coordinate_axis_distance')
def _(n):
    x=iv(n)+2;y=iv(n)+5
    return item(f'How far is the point ({-x},{y}) from the y-axis?',x,f'Distance from the y-axis is the absolute x-coordinate: |{-x}|={x}.')
@family('coordinate_reflection')
def _(n):
    x=iv(n)+2;y=iv(n)+3
    return item(f'Reflect the point ({x},{y}) in the y-axis. What is the x-coordinate of the image?',-x,f'Reflection in the y-axis changes x to −x, so the image is ({-x},{y}).')
@family('integral_definite_linear')
def _(n):
    k=iv(n);limit=2*k;answer=limit*limit//2
    return item(f'Evaluate the definite integral of x from 0 to {limit}.',answer,f'[x²/2] from 0 to {limit} = {limit}²/2 = {answer}.')
@family('integral_definite_quadratic')
def _(n):
    limit=3*iv(n);answer=limit**3//3
    return item(f'Evaluate the definite integral of x² from 0 to {limit}.',answer,f'[x³/3] from 0 to {limit} = {limit}³/3 = {answer}.')
@family('laplace_exp_shift')
def _(n):
    a=iv(n)+1;s=2*a+1;denominator=s-a
    return item(f'For f(t)=e^({a}t), find the denominator s−{a} of its Laplace transform at s={s}.',denominator,f'L{{e^({a}t)}}=1/(s−{a}); at s={s}, the denominator is {s}−{a}={denominator}.')
@family('fourier_frequency')
def _(n):
    f=iv(n)+1
    return item(f'A sinusoid is sin(2π×{f}t), with t in seconds. What is its frequency in hertz?',f,f'The standard form is sin(2πft); matching coefficients gives f={f} Hz.')
@family('limit_rational')
def _(n):
    a=iv(n)+2
    return item(f'Evaluate lim(x→{a}) (x²−{a*a})/(x−{a}).',2*a,f'Factor the numerator as (x−{a})(x+{a}); the limit is 2×{a}={2*a}.')
@family('derivative_at_point')
def _(n):
    a=iv(n)+1;b=iv(n)+2
    return item(f'For f(x)=x²+{b}x, find f′({a}).',2*a+b,f'f′(x)=2x+{b}; f′({a})=2×{a}+{b}={2*a+b}.')
@family('cube_surface_area')
def _(n):
    a=iv(n)+2
    return item(f'A cube has edge length {a} cm. Find its total surface area in cm².',6*a*a,f'Six square faces give 6a²=6×{a}²={6*a*a}.')
@family('cylinder_volume')
def _(n):
    r=iv(n)+1;h=iv(n)+3
    return item(f'A cylinder has radius {r} cm and height {h} cm. Find the coefficient of π in its volume.',r*r*h,f'V=πr²h=π×{r}²×{h}={r*r*h}π cm³.')
@family('gradient_at_point')
def _(n):
    x=iv(n)+1;y=iv(n)+2
    return item(f'For f(x,y)=x²+{y}y, find the x-component of ∇f at x={x}.',2*x,f'The x-partial derivative is 2x; at x={x} it is {2*x}.')
@family('directional_derivative')
def _(n):
    a=iv(n);b=a+1
    return item(f'For f(x,y)={5*a}x+{5*b}y, find the directional derivative along unit vector (3/5,4/5).',3*a+4*b,f'∇f=({5*a},{5*b}); dot with (3/5,4/5) gives {3*a}+{4*b}={3*a+4*b}.')
@family('complex_addition')
def _(n):
    a=iv(n);b=a+2;c=a+3;d=a+4
    return item(f'Find the real part of ({a}+{b}i)+({c}+{d}i).',a+c,f'Add real parts: {a}+{c}={a+c}.')
@family('complex_square')
def _(n):
    a=iv(n)+2;b=iv(n)
    return item(f'Find the real part of ({a}+{b}i)².',a*a-b*b,f'(a+bi)²=(a²−b²)+2abi; real part={a}²−{b}²={a*a-b*b}.')
@family('quadratic_complete_square')
def _(n):
    a=iv(n)+1
    return item(f'Complete x²+{2*a}x+{a*a}=(x+k)². Find k.',a,f'(x+{a})²=x²+{2*a}x+{a*a}; hence k={a}.')
@family('quadratic_axis')
def _(n):
    a=iv(n)+1;c=iv(n)+3
    return item(f'Find the x-coordinate of the axis of symmetry of y=x²−{2*a}x+{c}.',a,f'For ax²+bx+c, the axis is x=−b/(2a)={2*a}/2={a}.')
@family('set_difference')
def _(n):
    only_a=iv(n)+2;both=iv(n)+1
    return item(f'A Venn diagram has {only_a} elements only in A and {both} in A∩B. Find |A\\B|.',only_a,f'A\\B contains only the A-only region, which has {only_a} elements.')
@family('function_composition')
def _(n):
    a=iv(n)+1;b=iv(n)+2;x=iv(n)
    return item(f'Let f(x)=x+{a} and g(x)={b}x. Find f(g({x})).',b*x+a,f'g({x})={b*x}; f(g({x}))={b*x}+{a}={b*x+a}.')
@family('trig_complement')
def _(n):
    a=iv(n)+2
    return item(f'A right triangle has perpendicular sides {3*a} and {4*a}. Find the hypotenuse.',5*a,f'The 3:4:5 triangle scaled by {a} has hypotenuse 5×{a}={5*a}.')
@family('trig_height')
def _(n):
    d=iv(n)*10
    return item(f'From {d} m from a tower, the angle of elevation is 45°. Find its height in metres.',d,f'tan 45°=height/{d}=1; height={d} m.')
@family('age_three_people')
def _(n):
    a=iv(n)+4
    return item(f'Asha is {a} years old, Ben is 2 years older, and Chitra is 3 years older than Ben. Find their total age.',3*a+7,f'Their ages are {a}, {a+2}, {a+5}; total={3*a+7}.')
@family('age_ratio_future')
def _(n):
    k=iv(n)+2
    return item(f'Two siblings are {2*k} and {3*k} years old. How old will the older sibling be in {k} years?',4*k,f'Older age after {k} years={3*k}+{k}={4*k}.')
@family('mean_after_replacement')
def _(n):
    a=iv(n)+10;old=a-4;new=a+6
    return item(f'Five values have mean {a}. One value {old} is replaced by {new}. Find the new mean.',a+2,f'Total rises by {new-old}=10; mean rises by 10/5=2, giving {a+2}.')
@family('mean_after_addition')
def _(n):
    a=iv(n)+10;new=a+6
    return item(f'Five scores average {a}. A sixth score of {new} is added. Find the new mean.',a+1,f'New mean=(5×{a}+{new})/6={a+1}.')
@family('clock_hand_gain')
def _(n):
    minutes=2*iv(n)
    return item(f'Starting together at 12, how many degrees does the minute hand gain on the hour hand in {minutes} minutes?',11*iv(n),f'Relative speed=6−0.5=5.5°/min; gain=5.5×{minutes}={11*iv(n)}°.')
@family('calendar_day_shift')
def _(n):
    days=iv(n)+7
    return item(f'If Monday is weekday 0, what weekday number is {days} days after Monday?',days%7,f'Weekdays repeat every 7 days; {days} mod 7={days%7}.')
@family('coprime_lcm')
def _(n):
    a=iv(n)+2;b=a+1
    return item(f'Two consecutive positive integers are {a} and {b}. Find their LCM.',a*b,f'Consecutive integers are coprime, so LCM={a}×{b}={a*b}.')
@family('euclid_hcf')
def _(n):
    k=iv(n)+1
    return item(f'Find the HCF of {6*k} and {9*k}.',3*k,f'gcd(6×{k},9×{k})=3×{k}={3*k}.')
@family('fraction_add')
def _(n):
    a=iv(n)+1
    return item(f'Add {a}/4 and {a}/4. Give the numerator when the result is written over denominator 4.',2*a,f'Equal denominators: {a}/4+{a}/4={2*a}/4.')
@family('fraction_multiply')
def _(n):
    a=iv(n)+1
    return item(f'Multiply {a}/3 by 3. What whole number do you obtain?',a,f'({a}/3)×3={a}.')
@family('circular_seating')
def _(n):
    people=iv(n)+2
    return item(f'How many distinct circular seatings are possible for {people} different people, counting rotations as the same?',factorial(people-1),f'Circular arrangements of {people} distinct people = ({people}−1)!={factorial(people-1)}.')
@family('repeated_letters')
def _(n):
    other=iv(n);total=other+4
    return item(f'How many distinct arrangements can be made from A,A,B,B and {other} other distinct letters?',factorial(total)//4,f'Arrange {total} letters, dividing by 2! for each repeated pair: {total}!/(2!×2!)={factorial(total)//4}.')
@family('ratio_missing_part')
def _(n):
    a=iv(n)+1;b=a+3;unit=iv(n)+2
    return item(f'Two shares are in the ratio {a}:{b}. If the smaller share is {a*unit}, find the larger share.',b*unit,f'One part={a*unit}/{a}={unit}; larger share={b}×{unit}={b*unit}.')
@family('ratio_product')
def _(n):
    a=iv(n)+1;b=a+1;scale=iv(n)+3
    return item(f'A mixture uses {a*scale} parts of A and {b*scale} parts of B. Find their simplified ratio as the product of its two terms.',a*b,f'Cancel the common factor {scale}: ratio={a}:{b}; product={a}×{b}={a*b}.')
@family('interest_half_year')
def _(n):
    p=2000*iv(n);r=iv(n)+4
    return item(f'Find simple interest on {p} rupees at {r}% per year for six months.',p*r//200,f'SI=PRT/100 with T=1/2, so {p}×{r}/200={p*r//200}.')
@family('interest_two_rates')
def _(n):
    p=1000*iv(n);r=iv(n)+3
    return item(f'On {p} rupees for one year, how much more simple interest is earned at {r+2}% than at {r}%?',p*2//100,f'Rate difference is 2%; extra interest={p}×2/100={p*2//100}.')
@family('dividend_yield')
def _(n):
    price=100*iv(n);rate=iv(n)+3
    return item(f'A share costs {price} rupees and pays an annual dividend of {rate}% of its purchase price. Find the dividend.',price*rate//100,f'Dividend={price}×{rate}/100={price*rate//100}.')
@family('race_head_start')
def _(n):
    b_speed=iv(n)+2;a_speed=2*b_speed;seconds=iv(n)+3;lead=b_speed*seconds
    return item(f'Runner B starts {lead} m ahead at {b_speed} m/s while runner A follows at {a_speed} m/s. How many seconds until A catches B?',seconds,f'Relative speed={a_speed}−{b_speed}={b_speed} m/s; catch time={lead}/{b_speed}={seconds} seconds.')
@family('average_speed_equal')
def _(n):
    a=2*(iv(n)+2);b=3*a;distance=a*b;average=2*a*b//(a+b)
    return item(f'A vehicle travels {distance} km at {a} km/h, then {distance} km at {b} km/h. Find its average speed in km/h.',average,f'Equal-distance average speed=2ab/(a+b)=2×{a}×{b}/({a}+{b})={average}.')
@family('train_platform')
def _(n):
    length=10*iv(n);platform=20*iv(n);speed=10
    return item(f'A {length} m train crosses a {platform} m platform at {speed} m/s. How many seconds does it take?',(length+platform)//speed,f'Total distance={length}+{platform}={length+platform} m; time=distance/{speed}={(length+platform)//speed} s.')
@family('verbal_sentence_order')
def _(n):
    subjects=['teacher','student','researcher','engineer','artist','reader','writer','doctor','coach','speaker'];s=subjects[n]
    correct=f'The {s} carefully reviewed the answer.'
    choices=[correct,f'Carefully the {s} the answer reviewed.',f'The reviewed {s} carefully answer the.',f'The {s} answer carefully the reviewed.']
    return item(f'Choose the grammatically ordered sentence about the {s}.',correct,'A natural declarative order is subject, adverb, verb, object.',choices)
@family('verbal_verb_form')
def _(n):
    subjects=['teacher','student','researcher','engineer','artist','reader','writer','doctor','coach','speaker'];s=subjects[n]
    correct=f'The {s} has completed the task.'
    choices=[correct,f'The {s} have completes the task.',f'The {s} has complete the task.',f'The {s} having completed the task.']
    return item(f'Choose the correct present-perfect sentence with singular subject “{s}”.',correct,'A singular subject takes has + past participle.',choices)
@family('matrix_diagonal_det')
def _(n):
    a=iv(n)+1;b=a+2
    return item(f'Find the determinant of the diagonal matrix with diagonal entries {a} and {b}.',a*b,f'A diagonal matrix has determinant equal to the product of diagonal entries: {a}×{b}={a*b}.')
@family('matrix_scalar_trace')
def _(n):
    a=iv(n)+2
    return item(f'Find the trace of the 2×2 scalar matrix {a}I.',2*a,f'The diagonal entries are {a} and {a}; trace={a}+{a}={2*a}.')
@family('log_power')
def _(n):
    base=iv(n)+2;power=iv(n)+1
    return item(f'Evaluate log base {base} of {base}^{power}.',power,f'By definition, log_{base}({base}^{power})={power}.')
@family('surd_square')
def _(n):
    a=iv(n)+2
    return item(f'Simplify the principal square root of {a*a}.',a,f'The principal square root is nonnegative, so √({a*a})={a}.')

TOPIC_FAMILIES = {
('Logical Reasoning','Alphabet Series'): 'alphabet_next alphabet_skip alphabet_position alphabet_reverse alphabet_shift',
('Logical Reasoning','Critical Reasoning and Logic'): 'logic_implication logic_counterexample logic_conjunction logic_disjunction logic_transitive',
('Logical Reasoning','Data Sufficiency and Cubes'): 'cube_count cube_unpainted cube_one_face sufficiency_even sufficiency_sign',
('Logical Reasoning','Logical Reasoning'): 'logic_implication logic_counterexample logic_conjunction logic_disjunction logic_transitive',
('Logical Reasoning','Number Series'): 'number_series_linear number_series_square number_series_double number_series_alternate number_series_cube',
('Mathematics','Arithmetic Progressions'): 'ap_nth ap_sum ap_difference ap_missing ap_index',
('Mathematics','Coordinate Geometry'): 'coordinate_distance coordinate_midpoint coordinate_slope coordinate_intercept coordinate_quadrant',
('Mathematics','Differential Equations and Vectors'): 'ode_exponential ode_constant ode_second vector_dot vector_norm',
('Mathematics','Discrete Mathematics and Distributions'): 'discrete_edges discrete_degree binary_choices binomial_mean poisson_mean',
('Mathematics','Discrete Structures and OR'): 'discrete_edges discrete_degree binary_choices or_path or_capacity',
('Mathematics','Engineering Calculus and Special Functions'): 'derivative_power chain_rule integral_power integral_exponential optimization_vertex',
('Mathematics','Engineering Statistics and Markov Chains'): 'mean variance standard_deviation markov_step binomial_mean',
('Mathematics','Geometry'): 'rect_area triangle_area triangle_angles supplementary_angle polygon_diagonals',
('Mathematics','Integrals and Applications'): 'integral_power integral_linear integral_constant area_under_curve integral_exponential',
('Mathematics','Laplace and Fourier Transforms'): 'laplace_constant laplace_t laplace_exp fourier_dc fourier_period',
('Mathematics','Limits and Derivatives'): 'limit_polynomial derivative_power derivative_linear derivative_quadratic chain_rule',
('Mathematics','Linear Algebra and Eigenvalues'): 'determinant_two matrix_trace matrix_multiply eigen_diagonal eigen_sum',
('Mathematics','Linear Equations'): 'linear_one_step linear_two_step linear_brackets linear_balance linear_word',
('Mathematics','Matrices and Determinants'): 'determinant_two matrix_trace matrix_multiply matrix_inverse_det eigen_diagonal',
('Mathematics','Mensuration'): 'rect_area rect_perimeter triangle_area cube_volume circle_circumference',
('Mathematics','Multivariable and Vector Calculus'): 'vector_dot vector_norm vector_cross gradient divergence',
('Mathematics','Numerical Methods and Complex Analysis'): 'newton_step trapezoid_rule complex_modulus complex_conjugate optimization_vertex',
('Mathematics','Probability'): 'probability_bag probability_complement dice_outcomes coin_outcomes sample_space',
('Mathematics','Quadratic Equations'): 'quadratic_roots_sum quadratic_roots_product quadratic_discriminant quadratic_vertex quadratic_factor',
('Mathematics','Sets, Relations and Functions'): 'set_union set_complement function_evaluation direct_variation inverse_variation',
('Mathematics','Statistics'): 'mean missing_mean combined_mean variance standard_deviation',
('Mathematics','Trigonometry and Heights and Distances'): 'trig_sine trig_cosine trig_tangent trig_height trig_pythagoras',
('Quantitative Aptitude','Ages'): 'age_sum age_future age_ratio age_difference age_parent',
('Quantitative Aptitude','Averages'): 'mean missing_mean combined_mean weighted_mean median',
('Quantitative Aptitude','Clocks and Calendars'): 'clock_angle minutes_elapsed day_offset calendar_weeks clock_speed',
('Quantitative Aptitude','Compound Interest'): 'compound_amount compound_interest growth_double present_value compound_three',
('Quantitative Aptitude','Data Interpretation'): 'bar_total bar_difference pie_percent table_average growth_table',
('Quantitative Aptitude','HCF and LCM'): 'hcf lcm divisibility fraction_of remainder',
('Quantitative Aptitude','Linear Word Problems'): 'linear_one_step linear_two_step linear_brackets linear_balance linear_word',
('Quantitative Aptitude','Logarithms, Surds and Venn Diagrams'): 'logarithm square_root set_union set_complement function_evaluation',
('Quantitative Aptitude','Mensuration'): 'rect_area rect_perimeter triangle_area cube_volume circle_circumference',
('Quantitative Aptitude','Mixtures and Allegations'): 'mixture_concentration mixture_add mixture_ratio alligation replacement',
('Quantitative Aptitude','Number System & Fractions'): 'hcf lcm divisibility fraction_of remainder',
('Quantitative Aptitude','Percentages'): 'pct_of reverse_pct pct_change repeated_pct percentage_points',
('Quantitative Aptitude','Permutations and Combinations'): 'permutation combination arrangement choose_three binary_choices',
('Quantitative Aptitude','Pipes and Cisterns'): 'pipe_fill pipe_drain pipe_fraction work_rate worker_days',
('Quantitative Aptitude','Probability'): 'probability_bag probability_complement dice_outcomes coin_outcomes sample_space',
('Quantitative Aptitude','Profit and Loss'): 'profit_percent loss_percent selling_price discount_price markup',
('Quantitative Aptitude','Ratio and Proportion'): 'ratio_share ratio_total proportion direct_variation inverse_variation',
('Quantitative Aptitude','Simple Interest'): 'simple_interest principal interest_rate interest_time simple_amount',
('Quantitative Aptitude','Stocks, Shares and Races'): 'stock_dividend share_value race_lead race_time stock_gain',
('Quantitative Aptitude','Time and Work'): 'work_rate work_units worker_days inverse_variation pipe_fraction',
('Quantitative Aptitude','Time, Speed and Distance'): 'distance speed travel_time relative_speed train_cross',
('Verbal Aptitude','Verbal Ability'): 'verbal_synonym verbal_antonym verbal_agreement verbal_preposition verbal_inference',
}

EXTRA_TOPIC_FAMILIES = {
('Logical Reasoning','Alphabet Series'):'alphabet_triplets',
('Logical Reasoning','Critical Reasoning and Logic'):'logic_inverse',
('Logical Reasoning','Data Sufficiency and Cubes'):'logic_inverse',
('Logical Reasoning','Logical Reasoning'):'logic_inverse',
('Logical Reasoning','Number Series'):'triangular_series',
('Mathematics','Arithmetic Progressions'):'ap_two_terms',
('Mathematics','Coordinate Geometry'):'coordinate_triangle_area',
('Mathematics','Differential Equations and Vectors'):'vector_cross',
('Mathematics','Discrete Mathematics and Distributions'):'conditional_probability',
('Mathematics','Discrete Structures and OR'):'set_union',
('Mathematics','Engineering Calculus and Special Functions'):'limit_difference_quotient',
('Mathematics','Engineering Statistics and Markov Chains'):'poisson_mean',
('Mathematics','Geometry'):'circle_area',
('Mathematics','Integrals and Applications'):'trapezoid_rule',
('Mathematics','Laplace and Fourier Transforms'):'laplace_t_squared',
('Mathematics','Limits and Derivatives'):'limit_difference_quotient',
('Mathematics','Linear Algebra and Eigenvalues'):'matrix_inverse_det',
('Mathematics','Linear Equations'):'direct_variation',
('Mathematics','Matrices and Determinants'):'eigen_sum',
('Mathematics','Mensuration'):'circle_area',
('Mathematics','Multivariable and Vector Calculus'):'vector_sum',
('Mathematics','Numerical Methods and Complex Analysis'):'limit_difference_quotient',
('Mathematics','Probability'):'conditional_probability',
('Mathematics','Quadratic Equations'):'quadratic_evaluate',
('Mathematics','Sets, Relations and Functions'):'set_intersection',
('Mathematics','Statistics'):'weighted_mean',
('Mathematics','Trigonometry and Heights and Distances'):'coordinate_distance',
('Quantitative Aptitude','Ages'):'age_equation',
('Quantitative Aptitude','Averages'):'variance',
('Quantitative Aptitude','Clocks and Calendars'):'clock_overlap',
('Quantitative Aptitude','Compound Interest'):'pct_change',
('Quantitative Aptitude','Data Interpretation'):'weighted_mean',
('Quantitative Aptitude','HCF and LCM'):'gcd_lcm_product',
('Quantitative Aptitude','Linear Word Problems'):'direct_variation',
('Quantitative Aptitude','Logarithms, Surds and Venn Diagrams'):'set_intersection',
('Quantitative Aptitude','Mensuration'):'circle_area',
('Quantitative Aptitude','Mixtures and Allegations'):'mixture_weighted_price',
('Quantitative Aptitude','Number System & Fractions'):'square_root',
('Quantitative Aptitude','Percentages'):'percentage_reverse_discount',
('Quantitative Aptitude','Permutations and Combinations'):'sample_space',
('Quantitative Aptitude','Pipes and Cisterns'):'inverse_variation',
('Quantitative Aptitude','Probability'):'conditional_probability',
('Quantitative Aptitude','Profit and Loss'):'percentage_reverse_discount',
('Quantitative Aptitude','Ratio and Proportion'):'ratio_scale',
('Quantitative Aptitude','Simple Interest'):'simple_interest_difference',
('Quantitative Aptitude','Stocks, Shares and Races'):'profit_percent',
('Quantitative Aptitude','Time and Work'):'pipe_drain',
('Quantitative Aptitude','Time, Speed and Distance'):'race_time',
('Verbal Aptitude','Verbal Ability'):'verbal_punctuation',
}

ADDITIONAL_TOPIC_FAMILIES = {
('Logical Reasoning','Alphabet Series'): 'alphabet_pairs alphabet_word_shift',
('Logical Reasoning','Critical Reasoning and Logic'): 'sufficiency_even sufficiency_sign',
('Logical Reasoning','Data Sufficiency and Cubes'): 'cube_surface_area logic_implication',
('Logical Reasoning','Logical Reasoning'): 'sufficiency_even sufficiency_sign',
('Logical Reasoning','Number Series'): 'fibonacci_series prime_series',
('Mathematics','Arithmetic Progressions'): 'ap_average ap_term_count',
('Mathematics','Coordinate Geometry'): 'coordinate_axis_distance coordinate_reflection',
('Mathematics','Differential Equations and Vectors'): 'vector_sum gradient',
('Mathematics','Discrete Mathematics and Distributions'): 'set_union set_intersection',
('Mathematics','Discrete Structures and OR'): 'set_intersection logic_implication',
('Mathematics','Engineering Calculus and Special Functions'): 'derivative_linear limit_polynomial',
('Mathematics','Engineering Statistics and Markov Chains'): 'median weighted_mean',
('Mathematics','Geometry'): 'rect_perimeter circle_circumference',
('Mathematics','Integrals and Applications'): 'integral_definite_linear integral_definite_quadratic',
('Mathematics','Laplace and Fourier Transforms'): 'laplace_exp_shift fourier_frequency',
('Mathematics','Limits and Derivatives'): 'limit_rational derivative_at_point',
('Mathematics','Linear Algebra and Eigenvalues'): 'matrix_diagonal_det matrix_scalar_trace',
('Mathematics','Linear Equations'): 'age_equation age_sum',
('Mathematics','Matrices and Determinants'): 'matrix_diagonal_det matrix_scalar_trace',
('Mathematics','Mensuration'): 'cube_surface_area cylinder_volume',
('Mathematics','Multivariable and Vector Calculus'): 'gradient_at_point directional_derivative',
('Mathematics','Numerical Methods and Complex Analysis'): 'complex_addition complex_square',
('Mathematics','Probability'): 'binomial_mean poisson_mean',
('Mathematics','Quadratic Equations'): 'quadratic_complete_square quadratic_axis',
('Mathematics','Sets, Relations and Functions'): 'set_difference function_composition',
('Mathematics','Statistics'): 'median poisson_mean',
('Mathematics','Trigonometry and Heights and Distances'): 'trig_complement trig_tower_45',
('Quantitative Aptitude','Ages'): 'age_three_people age_ratio_future',
('Quantitative Aptitude','Averages'): 'mean_after_replacement mean_after_addition',
('Quantitative Aptitude','Clocks and Calendars'): 'clock_hand_gain calendar_day_shift',
('Quantitative Aptitude','Compound Interest'): 'repeated_pct growth_table',
('Quantitative Aptitude','Data Interpretation'): 'mean median',
('Quantitative Aptitude','HCF and LCM'): 'coprime_lcm euclid_hcf',
('Quantitative Aptitude','Linear Word Problems'): 'age_sum age_future',
('Quantitative Aptitude','Logarithms, Surds and Venn Diagrams'): 'log_power surd_square',
('Quantitative Aptitude','Mensuration'): 'cube_surface_area cylinder_volume',
('Quantitative Aptitude','Mixtures and Allegations'): 'weighted_mean ratio_share',
('Quantitative Aptitude','Number System & Fractions'): 'fraction_add fraction_multiply',
('Quantitative Aptitude','Percentages'): 'discount_price profit_percent',
('Quantitative Aptitude','Permutations and Combinations'): 'circular_seating repeated_letters',
('Quantitative Aptitude','Pipes and Cisterns'): 'work_units inverse_prop',
('Quantitative Aptitude','Probability'): 'binomial_mean poisson_mean',
('Quantitative Aptitude','Profit and Loss'): 'stock_gain pct_change',
('Quantitative Aptitude','Ratio and Proportion'): 'continued_ratio ratio_missing_part',
('Quantitative Aptitude','Simple Interest'): 'interest_half_year interest_two_rates',
('Quantitative Aptitude','Stocks, Shares and Races'): 'dividend_yield race_head_start',
('Quantitative Aptitude','Time and Work'): 'pipe_fill inverse_prop',
('Quantitative Aptitude','Time, Speed and Distance'): 'average_speed_equal train_platform',
('Verbal Aptitude','Verbal Ability'): 'verbal_sentence_order verbal_verb_form',
}

def build():
    assert set(TOPIC_FAMILIES)==set(TOPICS), (set(TOPICS)-set(TOPIC_FAMILIES),set(TOPIC_FAMILIES)-set(TOPICS))
    assert set(EXTRA_TOPIC_FAMILIES)==set(TOPICS)
    assert set(ADDITIONAL_TOPIC_FAMILIES)==set(TOPICS)
    output=[]
    for subject,topic in TOPICS:
        names=TOPIC_FAMILIES[(subject,topic)].split()+[EXTRA_TOPIC_FAMILIES[(subject,topic)]]+ADDITIONAL_TOPIC_FAMILIES[(subject,topic)].split()
        assert len(names)==8 and len(set(names))==8,(subject,topic,names)
        for family_index,name in enumerate(names):
            assert name in FAMILIES,name
            for variant in range(10):
                question,answer,working,kind,options=FAMILIES[name](variant)
                assert question and answer and working
                record={'id':f'offline-{TOPICS.index((subject,topic)):02d}-{family_index}-{variant}',
                        'subject':subject,'topic':topic,'difficulty':'Hard' if family_index in (5,7) else ['Easy','Medium','Hard'][family_index%3],
                        'question_type':kind,'question':question,'answer':answer,'step_by_step':working,
                        'source':'authored_offline_bank','approval_status':'approved'}
                if options: record['options']=options
                output.append(record)
    combined=BASE+EXTRA+output
    ids=[q['id'] for q in combined]
    assert len(ids)==len(set(ids))
    question_keys=[(q['subject'],q['topic'],q['question']) for q in combined]
    assert len(question_keys)==len(set(question_keys)), 'Duplicate question in one topic'
    counts=Counter((q['subject'],q['topic']) for q in combined)
    assert min(counts.values())>=75
    destination=DATA/'offline_challenge_expansion.json'
    destination.write_text(json.dumps(output,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(f'Wrote {len(output)} questions across {len(TOPICS)} topics to {destination.name}; minimum total per topic = {min(counts.values())}')

if __name__=='__main__': build()
