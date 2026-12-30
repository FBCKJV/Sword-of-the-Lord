cd "$(dirname "$0")"; set -e; export CLIP=2.6666667
for i in 0 1 2 3; do node shoot.cjs $i 4 > part$i.log 2>&1 & done; wait
n=$(ls f | wc -l); echo frames $n; [ $n = 3156 ]
ffmpeg -y -loglevel error -framerate 60 -i f/%05d.jpg -i s.wav -af "afade=t=out:st=50.6:d=1.9,loudnorm=I=-15:TP=-1.2" -c:v libx264 -preset medium -crf 19 -pix_fmt yuv420p -color_range tv -vf "scale=out_range=tv:out_color_matrix=bt709,format=yuv420p" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart planted-ad.mp4
echo encoded
