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

## What if we reward the best orders?

There are two places we can put the logarithm. For a sentence x, consider

- **Average loss** takes the mean of −log₂ Qπ(x) over orders.
- **Mixture loss** takes −log₂ of the average Qπ(x) over orders.

The first trains every sampled order. The second gives more gradient weight to orders that already assign high probability to this sentence. In our toy language, keeping the model fixed and averaging its probabilities brings the loss down from **2.115 to 2.024 bits**. Every conditional prediction is unchanged.

That is why I would hesitate to call the lower number evidence of better reasoning. The mixture can exploit errors that cancel. It also has a cost. If only two of n! orders give a sentence appreciable probability, and both give it about the same probability, a uniform mixture pays roughly log₂(n! / 2) extra bits relative to either good order.

A soft minimum over a few sampled orders and extra weight on the hardest orders pull training in different directions. I would compare both on the same held-out masks. I would also check whether an order that scores well with the answer in hand can be chosen **before** seeing the missing tokens.

## Two ways to spend another forward pass

This is where I would start an experiment on recurrence. Take the moment just before the model fills B. Both endpoints are now visible.

**More depth, K.** Keep the mask fixed and run another internal update. Can the model combine the two endpoints more reliably? A local neural cellular automaton can propagate evidence across several cells over successive updates. Repeating the same prediction without changing any state cannot do that.

**More reveal rounds, R.** Change what is visible, then ask whether a hidden state from the previous round is still useful. Before C was revealed, the model had good reason to expect another zero. If C turns out to be one, the correct probability for B drops from 0.9 to 0.5. Carrying over a confident guess can now hurt.

I would start with two tests. For K, freeze the visible tokens and measure the change in loss separately for agreeing and disagreeing endpoints. For state reuse across R, replay exactly the same reveals with the state reset, carried over, or shuffled between examples. Match the compute budget and keep the final visible context identical.

There is a limit to what any of these interventions can achieve. When the two endpoints disagree, the middle token really is a fair coin. A better model should become **less confident**. That is the result I would look for first.

## Further reading

- [Simple and Effective Masked Diffusion Language Models](https://arxiv.org/abs/2406.07524) develops the masked diffusion training objective.
- [Any-Order GPT as Masked Diffusion Model](https://arxiv.org/abs/2506.19935) separates the role of token order from architectural changes.
- [Train for the Worst, Plan for the Best](https://arxiv.org/abs/2502.06768) studies how hard training subproblems coexist with flexible decoding.
- [Diffusion Beats Autoregressive in Data-Constrained Settings](https://arxiv.org/abs/2507.15857) gives a useful counterpoint when data are scarce and training compute is abundant.

