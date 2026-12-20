---
title: Use Signal
published: 2023-02-05
edited: 2026-12-19
description: "Why I want you to use Signal."
closing:
  - src: letters/use-signal.png
    alt: A figure in silhouette against clouds, holding up an antenna.
    width: 507
    height: 900
---

I want you to use Signal. I often find myself annoying my friends and loved ones, convincing them to switch, and having the same conversation over and over again. The conversation goes something like this...

I know what you might say:<br>
What do I care?<br>
For what I use it, it’s fine.<br>
I have nothing to hide.<br>
Don’t worry, I’m not that important.<br>
I just use what everyone else is using.<br>
I had a dealer who used it.

No one cares about the dog memes your siblings send you, the latest gossip from your friend circle, the drinks you’re getting after work this Thursday, or even the most intimate text you send to your partner. What you might care about, however, is what kind of society you want to live in. It’s not about you, it’s about power.

Facebook Messenger is the [dogshit](https://www.securemessagingapps.com/index.html) of messaging apps. It is the equivalent of sending a letter and writing the content of the letter on the outside of the envelope; the only upside is that it’s faster. The messages are not end-to-end encrypted by default and Facebook can read and process them [1]. If I told you I live in a country where my government reads everyone’s letters, you’d look at me bewildered and call it authoritarian. Yet in many European countries that boast of democracy (Scandinavia), Facebook Messenger is the de facto communication platform. Yes, give yourself that bewildered look.

WhatsApp encrypts messages end-to-end. So now, we not only put the letter inside the envelope, but also encrypt the content such that it is incomprehensible to anyone except the person for whom the message is intended (unless you solve a really hard math problem, but we assume that’s impossible; this is the basic principle of modern cryptography) [2]. Major improvement. Still, WhatsApp is highly problematic. Before I can tell you why, we need to know what metadata is.

Metadata is data about data. For a message, data is the content of the message, while metadata is information about the sender, receiver(s), size, date and time, device and location. If I don’t know what you are saying, but know when, where, to whom and how much, I still know an awful lot. WhatsApp does not encrypt metadata. This means that in our letter analogy, they keep copies of the envelopes.

When this data is available at scale, one can learn a lot about society. How many friends does an average person have and how long does an average friendship last? How many communities is the average person a member of? How easy is it to predict someone's location? Does it become easier if I already know the location of one of their friends? How about two? This kind of analysis can give us [cool insights into human behavior](https://www.youtube.com/watch?v=gW4sy0X6pGk), but it's also scary. How strong is a given community, where "strong" means how many links can be removed before the community breaks down? In other words, which three people do I need to remove in order to kill this social movement?

This is [social network analysis](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0095978), [community detection](https://towardsdatascience.com/social-network-analysis-community-detection-2b19e836c76c/) and similar well-established academic fields which make their methods publicly available. The tools are available to everyone; the data is available to whom?

WhatsApp has over [three billion](https://techcrunch.com/2025/05/01/whatsapp-now-has-more-than-3-billion-users/) monthly active users. Read: they can attempt to answer all of the above questions for more than a third of all living humans. WhatsApp is owned by Meta, which also owns Facebook and Instagram. Read: Meta can combine the data of all three apps into a massive centralized data platform [3]. This is immense unaccountable power.

I think giving such power to a few shareholders is a heavy price to pay for texting and calling. Especially when you have free access to virtually the same service, which by design does not produce such power. Enter [Signal](https://signal.org/#signal).

Signal is a free privacy-focused instant messaging service. Signal encrypts both data and metadata, and its user data collection is minimal. Now, the letter is encrypted, the envelope is encrypted, and they don't keep copies of the envelopes. Signal has proven itself both technically (uses recommended cryptographic primitives, code is open source, security has been independently reviewed) and legally (subpoenaed in [2016](https://signal.org/bigbrother/eastern-virginia-grand-jury/) and [2021](https://signal.org/bigbrother/central-california-grand-jury/) [4], Signal complied and provided all the data it had on the user: two timestamps for when the account was created and when it was last active).

The only real hurdle to switching to Signal is adoption [5]. If we start having it as an option, and then nudge our contacts to move over time, we can get there. Imagine going to a protest about a cause close to your heart, fists in the air, throats sore from shouting the slogans. Now keep that image in mind and go download the Signal app. You’re essentially doing the same. (Not entirely, because embodied collectivity builds political subjectivity, but you know... allow me a feel-good metaphor.)

Happy messaging.

---

Notes:

1. This is no longer correct: Meta rolled out end-to-end encryption for Messenger in December 2023. However, in May 2026 they removed end-to-end encryption for Instagram DMs. So what I say here still applies to Instagram, while Messenger is now similar to WhatsApp.
2. AI is challenging this assumption. In December 2026, [the NSA issued advice](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/) for an immediate push towards post-quantum cryptography. Signal is already substantially quantum-resistant; WhatsApp and Messenger are not. Roughly, this means they are vulnerable to harvest-now-decrypt-later attacks: if someone is recording the encrypted messages now, once the mathematical problem that makes them hard to decrypt is solved, they can read the entire history of messages.
3. Linking WhatsApp to other Meta accounts is off globally by default. Outside the EU, Meta has more freedom to combine data across Facebook and Instagram. In the EU, the law requires the user’s permission first.
4. More recently subpoenaed again in [March 2026](https://signal.org/bigbrother/district-of-columbia/) and [November 2026](https://signal.org/bigbrother/district-of-columbia-2/).
5. The so-called [Cold Start Problem](https://www.coldstart.com/) of digital social networks.

_I initially circulated a version of this text to my friends some years ago. Some converts, eventually growing tired themselves of having the same conversation again, grabbed it and circulated it further. With that impetus, I felt emboldened to make the text available here._

_Since then, the text has unfortunately both aged very well (collective privacy is as important as ever) and gone completely out of touch (it was written pre-ChatGPT). Still, I think the sentiment behind it remains relevant, so I'll try to keep it alive here: correcting the text with annotations and links where needed, and floating updates to the extent I manage._

_Signal has grown and running it isn't cheap. The estimated cost for 2025 was [$50 million a year](https://signal.org/blog/signal-is-expensive/). Their ambition is to sustain it through small donations. So if you can, consider [donating](https://signal.org/donate/)._

_[bitchat](https://bitchat.free/) was published in the meantime, and while it is young and will probably get updated along the way, I would recommend downloading it. It's a messaging app that serves a very different but complementary purpose. It uses Bluetooth mesh networks to create ad hoc communication networks using only the devices present in physical proximity._

_Also in the meantime, the creator of Signal has sounded the alarm about how AI chats are the latest domain where we have yet to develop a privacy culture. He describes unencrypted conversations with AI as [confessions to a data lake](https://confer.to/blog/2025/12/confessions-to-a-data-lake/). As of October 2026, [1.2 billion people confess weekly to ChatGPT](https://openai.com/index/pbc-impact-report-2026/)._
