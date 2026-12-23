export const families=['Speed and time','Percentage change','Linear equations','Differentiation','Combinations','Cube painting','Ratios and sharing','Time and work','Simple interest','Probability'];
export function generate(f:number,l:number){
  const pick=()=>Math.floor(Math.random()*10)+3;
  const x=pick(),y=pick(),z=pick(),v=5*x,diceSum=2+z%11;
  const cases:[string,number,string][][]=[
    [[`Travel ${v*y} km in ${y} hours. Speed in km/h?`,v,'Distance ÷ time'],
     [`At ${v} km/h how many minutes for ${v*y} km?`,60*y,'Distance ÷ speed × 60'],
     [`Two trains at ${v} and ${5*z} km/h approach from ${(v+5*z)*y} km apart. Hours until they meet?`,y,'Divide distance by the sum of speeds']],
    [[`Find ${x}% of ${100*y}.`,x*y,'Multiply by percent and divide by 100'],
     [`After a ${x}% increase the price is ${(100+x)*y}. Original price?`,100*y,'Divide by the growth multiplier'],
     [`A price of ${10000*z} rises ${x}% then falls ${y}%. Final price?`,z*(100+x)*(100-y),'Apply the two percentage multipliers in order']],
    [[`Solve ${y}x = ${x*y}`,x,'Divide both sides by the coefficient'],
     [`Solve ${y}x + ${z} = ${x*y+z}`,x,'Subtract the constant and divide'],
     [`Solve ${y+2}(x + ${z}) = 2x + ${x*y+(y+2)*z}`,x,'Expand, collect x terms and divide']],
    [[`Differentiate ${x}t at t = ${y}.`,x,'The derivative of a linear term is its coefficient'],
     [`Slope of ${x}t² at t = ${y}?`,2*x*y,'Use 2at'],
     [`Slope of ${x}t³ + ${z}t at t = ${y}?`,3*x*y*y+z,'Use 3at² + b']],
    [[`Ordered pairs of distinct people from ${x}?`,x*(x-1),'Multiply n by n − 1'],
     [`Unordered pairs from ${x} people?`,x*(x-1)/2,'Divide ordered pairs by two'],
     [`Committees of three from ${x+2} people?`,(x+2)*(x+1)*x/6,'Divide ordered triples by six']],
    [[`Cut a cube into ${x} pieces per edge. Total small cubes?`,x**3,'Cube the edge count'],
     [`Paint all faces before cutting ${x} pieces per edge. How many unpainted cubes?`,(x-2)**3,'Remove the outer layers then cube'],
     [`Paint a cube then cut ${x} pieces per edge. How many cubes have exactly one painted face?`,6*(x-2)**2,'Count face interiors across six faces']],

    [[`Share ${z*(x+y)} tokens in the ratio ${x}:${y}. How many in the first share?`,x*z,'Divide by the total number of ratio parts, then multiply by the first part'],
     [`Two shares are in the ratio ${x}:${x+y}. The larger exceeds the smaller by ${y*z}. Find the total.`,(2*x+y)*z,'Use the difference in ratio parts to find one part'],
     [`A box starts with ${x*z} red and ${y*z} blue tokens. How many reds must be added to make the ratio ${x+1}:${y}?`,z,'The blue side stays fixed, so one extra ratio part is needed']],
    [[`A worker makes ${x*y} units in ${y} hours. How many units per hour?`,x,'Divide output by time'],
     [`Two identical workers each take ${2*x} hours for a job alone. How many hours together?`,x,'Add their fractional work rates, then invert'],
     [`Pump A fills a tank in ${2*x} hours. A drain empties it in ${4*x} hours. How many hours with both running from empty?`,4*x,'Subtract the drain rate from the pump rate, then invert']],
    [[`Find simple interest on ${100*x} at ${y}% for one year.`,x*y,'Multiply principal by annual rate divided by 100'],
     [`At ${y}% simple interest for ${z} years, a loan earns ${x*y*z} in interest. Find the principal.`,100*x,'Divide interest by rate times years'],
     [`A deposit of ${100*x} grows to ${100*x+x*y*z} at ${y}% simple interest. How many years passed?`,z,'Subtract the principal, then divide by the interest earned per year']],
    [[`A bag contains ${x} red and ${y} blue balls. How many equally likely single-ball draws are red?`,x,'Count the favorable outcomes'],
     [`Two standard six-sided dice are rolled. How many ordered outcomes sum to ${diceSum}?`,6-Math.abs(7-diceSum),'Count first-die values whose complement is between 1 and 6'],
     [`A bag contains ${x} red and ${y} blue tokens. Two distinct tokens are drawn in order. In how many ordered outcomes do the colors differ?`,2*x*y,'Count red then blue and blue then red separately']]

  ];
  return cases[f][l];
}
