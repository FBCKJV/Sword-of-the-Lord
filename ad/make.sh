# bash make.sh <film> <folder> : films one ad (main, youth, church or home) at 1080x1920, 60 frames a second, into <folder>/planted-<film>.mp4
A="$(cd "$(dirname "$0")" && pwd)"; set -e; export FILM=$1 CLIP=2.6666667; OUT="$2/$1"; export OUT; mkdir -p "$OUT"; cd "$OUT"
S=$(node -e "console.log(require('fs').readFileSync('$A/shoot.cjs','utf8').match(/$1:\{[^}]*sec:([\d.]+)/)[1])"); N=$(node -e "console.log(Math.round($S*60))")
[ -s s.wav ] || { node "$A/shoot.cjs" a > sound.log 2>&1; ffmpeg -y -loglevel error -f s16le -ar 48000 -ac 2 -i sound.pcm -t $S s.wav; }
[ "$3" = sound ] && { echo "$1 sound $S s"; exit; }
for i in 0 1 2 3; do node "$A/shoot.cjs" $i 4 > part$i.log 2>&1 & done; wait
n=$(ls | grep -c '^[0-9]*\.jpg$'); echo "$1 frames $n of $N"; [ $n = $N ]
F=$(node -e "console.log($S-1.9)")
ffmpeg -y -loglevel error -framerate 60 -i %05d.jpg -i s.wav -af "afade=t=out:st=$F:d=1.8,loudnorm=I=-15:TP=-1.2" -c:v libx264 -preset medium -crf 19 -pix_fmt yuv420p -color_range tv -vf "scale=out_range=tv:out_color_matrix=bt709,format=yuv420p" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart ../planted-$1.mp4
echo "$1 encoded"
