---
layout: journal
title: "Any-Order Language Model Pretraining"
description: "Six ways to predict three tokens. All six have the same entropy, yet two cost a small model an extra 0.531 bits. Where does the gap come from?"
date: 2026-12-26
permalink: /blog/any-order-language-model-pretraining/
---

Imagine training a language model on sentences that are only three tokens long. Give it the first token and ask it to predict the second. It does well. Ask it to skip the second token and predict the third, and suddenly it struggles.

I used to find the obvious explanation quite convincing. Skipping a token makes the prediction harder. But we still have to come back and predict the missing token. By then we know **both** of its neighbours. Shouldn't we get those bits back?

With the true distribution, we get every bit back. With a small model, we might lose twice.

## A language with eight sentences

Consider a language with two tokens, 0 and 1. A sentence has three positions, A, B and C. The first token is a fair coin flip. Each subsequent token copies its predecessor with probability 0.9 and flips it otherwise.

Take the sentence **000**. Reading from left to right, its probability is easy to calculate.

> P(000) = 0.5 × 0.9 × 0.9 = 0.405.

Now reveal the two ends first. Given A = 0, how likely is C = 0? There are two ways to get there. We can copy twice or flip twice. So the answer is 0.9² + 0.1² = **0.82**.

Then we fill in the middle. Given that both ends are zero, the probability that the middle is also zero rises to 0.81 / 0.82, or about **98.78%**.

> P(000) = 0.5 × 0.82 × (0.81 / 0.82) = 0.405.

The second prediction got harder. The last one got easier by exactly the right amount. This is the chain rule at work, and it holds for every sentence in this language.

## Where the bits go

Give the model one restriction. It can look at **one immediately adjacent revealed token**. If both neighbours are visible, it uses the left one. If neither is visible, it predicts a fair coin. Within those limits it has learned the correct probabilities perfectly.

In the order A → B → C, this model is exact. It is also exact going backwards. In fact, it can start in the middle and get everything right.

In the order A → C → B, it makes two mistakes. It cannot see across the gap from C to A, so it predicts 0.5 instead of 0.82. Then it cannot combine the two neighbours of B, so it predicts 0.9 instead of 0.9878. Its probability for 000 falls to **0.225**.

But try **001**. The very same model now assigns 0.225 to a sentence whose true probability is just 0.045. A bad order can look excellent on an individual example. To measure the cost, we have to average over the data distribution.

<div id="order-lab" class="order-lab" markdown="0">
<p><strong>Try all six orders</strong> · Pick a sentence and a reveal order.</p>
<label>Sentence <select aria-label="Sentence" id="sentence"><option>000</option><option>001</option><option>010</option><option>011</option><option>100</option><option>101</option><option>110</option><option>111</option></select></label>
<label>Order <select aria-label="Reveal order" id="order"><option>ABC</option><option selected>ACB</option><option>BAC</option><option>BCA</option><option>CAB</option><option>CBA</option></select></label>
<output id="outcome" aria-live="polite">For 000 in order ACB, the true probability is 0.405 and the local model gives 0.225.</output>
</div>
<style>
.order-lab{margin:1.7em 0;padding:18px 22px;background:#f6ede4;border-radius:12px;font:16px/1.6 system-ui;color:#452521}
.order-lab p{margin:0 0 12px}.order-lab label{display:inline-block;margin:4px 12px 4px 0}.order-lab select{font:inherit;border:1px solid #bb9582;background:#fffdf9;color:#763520;padding:5px 10px;border-radius:6px}.order-lab output{display:block;margin-top:16px;font-variant-numeric:tabular-nums}.order-lab b{color:#853c28}
</style>
<script>
(function(){
  const root=document.getElementById('order-lab');
  const xs=Array.from({length:8},(_,i)=>i.toString(2).padStart(3,'0'));
  const step=(a,b)=>a===b?0.9:0.1;
  const prob=x=>0.5*step(x[0],x[1])*step(x[1],x[2]);
  function local(x,order){
    const seen=new Set();
    return [...order].map(k=>{
      const i='ABC'.indexOf(k);
      const j=[i-1,i+1].find(n=>seen.has(n));
      seen.add(i);
      return j===undefined?0.5:step(x[i],x[j]);
    });
  }
  function update(){
    const x=root.querySelector('#sentence').value;
    const order=root.querySelector('#order').value;
    const q=y=>local(y,order).reduce((a,b)=>a*b,1);
    const cost=-xs.reduce((s,y)=>s+prob(y)*Math.log2(q(y)),0);
    root.querySelector('output').innerHTML='<b>'+[...order].join(' → ')+'</b><br>Local model: '+local(x,order).join(' × ')+' = <b>'+q(x).toFixed(3)+'</b><br>True probability: '+prob(x).toFixed(3)+'<br>Mean loss over all eight sentences: <b>'+cost.toFixed(3)+' bits</b>';
  }
  root.addEventListener('change',update);update();
})();
</script>

Here are the exact expected losses, rounded to three decimals. The unit is bits per three-token sentence.

| Reveal order | True distribution | Local model |
| --- | ---: | ---: |
| ABC, CBA, BAC, BCA | 1.938 | 1.938 |
| ACB, CAB | 1.938 | 2.469 |
| Uniform average | 1.938 | 2.115 |

The extra **0.531 bits** in the two difficult orders have a useful interpretation. In this example the model misses the dependence between the endpoints, which costs 0.320 bits. Ignoring the right neighbour when filling the middle costs another 0.211 bits. A model that learns to bridge gaps can still fail to use the evidence on both sides.

## What masked pretraining asks a model to learn

For any fixed order π, let Qπ be the joint distribution obtained by multiplying the model's one-token predictions in that order. The average loss under the true data distribution P decomposes as

> L(π) = H(P) + D<sub>KL</sub>(P ‖ Qπ).

The first term is the same for every order. The second measures the price of the predictions our particular model makes along that path. In a transformer, attention can already reach across the gap. The open question is how well a shared network learns the many different computations those gaps demand.

There is a precise connection to masked diffusion. In a uniformly random reveal order, every possible number of remaining masks, from one to the sequence length, occurs exactly once. With **m** positions still masked, the next position is uniform among those m. We can therefore compute the expected total loss by summing, over m, the expected **average** loss on the m masked positions of a uniformly sampled mask set.

This gives an any-order interpretation of the corresponding masked objective. The weighting matters. Changing which masks we sample or how we weight their losses can change the objective. Revealing several tokens independently in one step also introduces a separate issue. Even perfect single-token marginals can miss dependencies within the group.

For example, suppose two missing tokens must agree and either value is equally likely. Two independent draws disagree half the time. A sequential reveal can use the first draw to determine the second. Measuring a pretraining loss alone will not tell us which error we are seeing during generation.

## What changes when we move from images to language?

Imagine a photograph of a dog chasing a cyclist. If I draw the wheels before the dog, I can still end up with exactly the same picture. A raster scan gives me a convenient way to visit the pixels. The scene itself gives me little reason to start in the top left.

Now write a caption. “The dog chased the cyclist” and “The cyclist chased the dog” contain the same words. Their positions tell us who did the chasing.

It is tempting to conclude that a language model should always generate from left to right. But I just changed **where the words go**. What happens if I change only **when they appear**?

Suppose I show you “The ___ chased the cyclist” and reveal “dog” last. The dog is still doing the chasing. I have changed the prediction problem without changing the sentence.

That distinction matters in both domains. An image model must preserve spatial relations even if it generates patches in random order. A language model must preserve linguistic relations even if it fills a sentence from the middle out. Language gives us a particularly useful default order for continuation. Whether that order also makes a good curriculum for learning every other task is a separate question.

## What if we reward the best orders?

There are two places we can put the logarithm. For a sentence x, consider

- **Average loss** takes the mean of −log₂ Qπ(x) over orders.
- **Mixture loss** takes −log₂ of the average Qπ(x) over orders.

The first trains every sampled order. The second gives more gradient weight to orders that already assign high probability to this sentence. In our toy language, keeping the model fixed and averaging its probabilities brings the loss down from **2.115 to 2.024 bits**. Every conditional prediction is unchanged.

That is why I would hesitate to call the lower number evidence of better reasoning. The mixture can exploit errors that cancel. It also has a cost. If only two of n! orders give a sentence appreciable probability, and both give it about the same probability, a uniform mixture pays roughly log₂(n! / 2) extra bits relative to either good order.

A soft minimum over a few sampled orders and extra weight on the hardest orders pull training in different directions. I would compare both on the same held-out masks. I would also check whether an order that scores well with the answer in hand can be chosen **before** seeing the missing tokens.

## Two ways to spend another forward pass

This is where I would start an experiment on recurrence. Take the moment just before the model fills B. Both endpoints are now visible.

**More depth, K.** Keep the mask fixed and run another internal update. Can the model combine the two endpoints more reliably? Repeating the same prediction without changing any state cannot do that.

**More reveal rounds, R.** Change what is visible, then ask whether a hidden state from the previous round is still useful. Before C was revealed, the model had good reason to expect another zero. If C turns out to be one, the correct probability for B drops from 0.9 to 0.5. Carrying over a confident guess can now hurt.

I would start with two tests. For K, freeze the visible tokens and measure the change in loss separately for agreeing and disagreeing endpoints. For state reuse across R, replay exactly the same reveals with the state reset, carried over, or shuffled between examples. Match the compute budget and keep the final visible context identical.

There is a limit to what any of these interventions can achieve. When the two endpoints disagree, the middle token really is a fair coin. A better model should become **less confident**. That is the result I would look for first.

## Do we really need to learn every order?

Go back to the three-token language. The model could start in the middle and still get everything right. What mattered was whether the next prediction could use a familiar local relationship. How far could we take that idea?

Consider a row of eight integers. Each number is one greater than the number to its left. I give you only the fourth number, **4**.

In one round, a known number can tell its left neighbour to subtract one and its right neighbour to add one. Newly filled positions have to wait until the next round before they can pass the information on.

<div class="order-lab" id="rule-lab" markdown="0">
<p><strong>One rule, eight positions</strong></p>
<div id="rule-cells" aria-live="polite">· · · 4 · · · ·</div>
<div id="rule-controls" hidden>
<label for="seed-position">Starting position</label>
<select id="seed-position" aria-label="Starting position"><option>1</option><option>2</option><option>3</option><option selected>4</option><option>5</option><option>6</option><option>7</option><option>8</option></select>
<div><button type="button" id="rule-next">Next round →</button> <button type="button" id="rule-reset">Reset</button></div>
</div>
</div>
<style>
#rule-cells{margin:14px 0;font-family:monospace;font-size:18px}
#rule-cells div{display:grid;grid-template-columns:2em repeat(8,1fr);gap:3px;margin:4px 0;text-align:center}
#rule-cells span,#rule-cells b{padding:4px 0;background:#fffaf6;border-radius:4px}
#rule-cells b{background:#853c28;color:white}
#rule-controls button{font-size:14px;padding:6px 10px;margin-top:8px}
#rule-controls button:disabled{opacity:.5;cursor:default}
</style>
<script>
(function(){
  const cells=document.getElementById('rule-cells');
  const start=document.getElementById('seed-position');
  const next=document.getElementById('rule-next');
  let row,round;
  function render(previous){
    const line=document.createElement('div');
    line.setAttribute('aria-label','Round '+round);
    line.append('R'+round);
    row.forEach((n,i)=>{
      const el=document.createElement(n!=null && previous[i]==null?'b':'span');
      el.textContent=n==null?'·':n;
      line.append(el);
    });
    cells.append(line);
    next.disabled=row.every(n=>n!=null);
  }
  function reset(){
    cells.replaceChildren();
    row=Array(8).fill(null);
    row[Number(start.value)-1]=4;
    round=0;
    render([]);
  }
  next.onclick=()=>{
    const prev=row;
    row=prev.map((n,i)=>{
      if(n!=null)return n;
      if(prev[i-1]!=null)return prev[i-1]+1;
      if(prev[i+1]!=null)return prev[i+1]-1;
      return null;
    });
    round++;
    render(prev);
  };
  start.onchange=reset;
  document.getElementById('rule-reset').onclick=reset;
  reset();
  document.getElementById('rule-controls').hidden=false;
})();
</script>

After one round we have 3, 4 and 5. After four rounds we have the entire row. Move the 4 to the first position and the same rule gives us 4 through 11 in seven rounds. In both cases, the distance to the furthest empty position determines how many rounds we need.

Here is the part I find interesting. Suppose a model saw only rows of length eight during training. If it learned the update rule exactly, we could give it a longer row and let it run longer, provided it could represent the new numbers. If it learned that position five usually contains a 5, even moving the starting point would break it.

The example separates three things that are easy to conflate. The numbers have an order in the finished row. We choose which number to reveal first. The computation can then spread in both directions at once.

Real language gives us a tougher test. The word after “The” is uncertain, and a new clue can overturn a guess made many steps ago. Even our three-token language required a change of confidence when the endpoints disagreed. A reusable rule for language would have to carry uncertainty and revise it as evidence arrives.

So do we need random orders during pretraining? The chain rule alone gives us no reason to require them. Random masks might still be useful because they make shortcuts harder to rely on. I would train one model on a few structured patterns and another on random masks, match their compute, then test both on unseen patterns, longer sequences, and finally both changes together.

If the first model succeeds, we have evidence that some of the flexibility we want at inference can emerge from a much narrower training curriculum. If it fails only on longer sequences, changing the mask distribution may be solving the wrong problem.

**Could we learn the rules once and apply them in any order, at any length?**

## Further reading

- [Simple and Effective Masked Diffusion Language Models](https://arxiv.org/abs/2406.07524) develops the masked diffusion training objective.
- [Any-Order GPT as Masked Diffusion Model](https://arxiv.org/abs/2506.19935) separates the role of token order from architectural changes.
- [Train for the Worst, Plan for the Best](https://arxiv.org/abs/2502.06768) studies how hard training subproblems coexist with flexible decoding.
- [Diffusion Beats Autoregressive in Data-Constrained Settings](https://arxiv.org/abs/2507.15857) gives a useful counterpoint when data are scarce and training compute is abundant.

