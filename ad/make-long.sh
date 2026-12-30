# bash make-long.sh <folder> [sound|join] : films the widescreen video, seven scenes (l1 to l7) joined with short fades, into <folder>/planted-long.mp4
# TALL=1 films it 1080x1920 with the captions above the phone.
A="$(cd "$(dirname "$0")" && pwd)"; set -e; mkdir -p "$1"; cd "$1"; L="l1 l2 l3 l4 l5 l6 l7"
sec(){ node -e "console.log(require('fs').readFileSync('$A/shoot.cjs','utf8').match(/\b$1:\{[^}]*sec:([\d.]+)/)[1])"; }
snd(){ mkdir -p $1; [ -s $1/s.wav ] || { FILM=$1 OUT=$1 node "$A/shoot.cjs" a > $1/sound.log 2>&1; ffmpeg -y -loglevel error -f s16le -ar 48000 -ac 2 -i $1/sound.pcm -t $(sec $1) $1/s.wav; }; }
for l in $L; do while [ $(jobs -rp | wc -l) -ge 4 ]; do sleep .5; done; snd $l & done; wait
[ "$2" = sound ] && exit
for l in $L; do [ "$2" = join ] && break; for i in 0 1 2 3; do FILM=$l OUT=$l node "$A/shoot.cjs" $i 4 > $l/part$i.log 2>&1 & done; wait
  n=$(ls $l | grep -c '^[0-9]*\.jpg$'); N=$(node -e "console.log(Math.round($(sec $l)*60))"); echo "$l frames $n of $N"; [ $n = $N ]; done
X=0.4; in=""; v="[0:v]"; a="[0:a]"; f=""; t=0; k=0
for l in $L; do in="$in -framerate 60 -i $l/%05d.jpg -i $l/s.wav"; done
for l in $L; do s=$(sec $l); if [ $k -gt 0 ]; then o=$(node -e "console.log(+($t-$X).toFixed(3))"); f="$f$v[$((2*k)):v]xfade=duration=$X:offset=$o[v$k];$a[$((2*k+1)):a]acrossfade=d=$X[a$k];"; v="[v$k]"; a="[a$k]"; t=$(node -e "console.log(+($t+$s-$X).toFixed(3))"); else f="";t=$s; fi; k=$((k+1)); done
f=$(echo "$f" | sed 's/\[0:a\]\[3:a\]/[1:a][3:a]/')
ffmpeg -y -loglevel error $in -filter_complex "${f}[v6]scale=out_range=tv:out_color_matrix=bt709,format=yuv420p[V];[a6]afade=t=out:st=$(node -e "console.log($t-1.9)"):d=1.8,loudnorm=I=-15:TP=-1.2[A]" -map "[V]" -map "[A]" -c:v libx264 -preset medium -crf 18 -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -ar 48000 -movflags +faststart planted-long.mp4
echo "encoded $t s"
